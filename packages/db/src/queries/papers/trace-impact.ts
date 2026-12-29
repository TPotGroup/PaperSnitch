import { listLinks } from '@papersnitch/contracts'
import { sql, type SQL } from 'drizzle-orm'
import type { Database } from '../../connection/database.ts'
import { claimAliases } from '../claims/aliases.ts'
import { passageJson, quotedSource } from '../discussions/passages.ts'

type Input = ReturnType<typeof listLinks.params.parse> &
  ReturnType<typeof listLinks.query.parse>
type Analysis = Extract<
  ReturnType<typeof listLinks.response.parse>['links'][number],
  { kind: 'analysis' }
>
type Trace = NonNullable<Analysis['trace']>
type Row = Pick<Trace, 'fromTitle' | 'toTitle' | 'responses'> & {
  link: Analysis
}
type Step = { link: Analysis; path: string[] }
type Review = NonNullable<
  NonNullable<ReturnType<typeof listLinks.response.parse>['impact']>['reviews']
>[number]
type Check = Review['checks'][number]

// Only compare reports on the same citation of the same quoted passage.
// An unsuccessful search cannot overturn a reading of the citation itself.
function currentReviews(reviews: Review[]) {
  const byCitation = new Map<string, { review: Review; check: Check }[]>()
  for (const review of reviews) {
    for (const check of review.checks) {
      const key = JSON.stringify([review.via?.url, check.url])
      const group = byCitation.get(key) ?? []
      group.push({ review, check })
      byCitation.set(key, group)
    }
  }
  const selected = new Map<Check, Check>()
  const strength = {
    unclear: 0,
    screened: 1,
    other: 2,
    repeats: 2,
    mentions: 2,
    relies: 2,
    calculation: 2,
    conclusion: 2,
    independent: 2,
  }
  for (const group of byCitation.values()) {
    const { check } = group.reduce((a, b) =>
      strength[a.check.outcome] > strength[b.check.outcome] ? a : b,
    )
    const previous = group
      .filter((entry) => entry.check !== check)
      .map(({ check: other, review }) => ({
        ...other,
        discussionPaperId: review.discussionPaperId,
        discussionId: review.discussionId,
        replyId: review.replyId,
      }))
    selected.set(check, previous.length ? { ...check, previous } : check)
  }
  return reviews
    .map((review) => ({
      ...review,
      checks: review.checks.flatMap((c) => selected.get(c) ?? []),
    }))
    .filter((review) => review.checks.length)
}

async function citationReviews(
  db: Database,
  paperId: string,
  claim: string | undefined,
  anchor: Analysis | undefined,
) {
  if (!anchor && !claim) return []
  const { rows } = await db.execute<{ id: string; review: Review }>(sql`
    select p.id, p.review || ${quotedSource} || jsonb_build_object(
      'id',p.id,'paperId',v.paper_id,'paperTitle',paper.title,
      'passage',${passageJson('p')} - 'review',
      'discussionPaperId',d.paper_id,'discussionId',d.id,'replyId',m.reply_id
    ) as review
    from passages p join paper_versions v on v.id=p.version_id
    join papers paper on paper.id=v.paper_id
    join message_passages m on m.passage_id=p.id
    left join replies b on b.id=m.reply_id
    join discussions d on d.id=coalesce(m.discussion_id,b.discussion_id)
    join passages selected on selected.id=${
      anchor
        ? sql`(select to_passage from relationship_assertions where id=${anchor.id})`
        : sql`${claim}::uuid and (selected.review is not null or selected.is_claim)`
    }
    where p.review is not null and v.paper_id=${paperId}
      and (p.version_id,p.first_page,p.last_page,p.quotation)=
          (selected.version_id,selected.first_page,selected.last_page,selected.quotation)
    order by coalesce(b.created_at,d.created_at),p.id`)
  return currentReviews(rows.map((row) => row.review))
}

export const dependencyRelations = [
  'uses',
  'depends on',
  'relies on',
  'repeats',
  'relies',
  'calculation',
  'conclusion',
]

function classify(link: Analysis): Trace['status'] {
  const relation = link.relation.toLowerCase()
  if (
    [
      'background',
      'mentions',
      'independent',
      'background only',
      'context',
      'context only',
    ].includes(relation)
  )
    return 'context'
  if (
    ['disputes', 'contradicts', 'challenges', 'corrects', 'refutes'].includes(
      relation,
    )
  )
    return 'contrary'
  if (
    dependencyRelations.includes(relation) &&
    link.sources.from.status === 'match' &&
    link.sources.to.status === 'match'
  )
    return 'candidate'
  return 'unknown'
}

function samePassage(a: Analysis['to'], b: Analysis['to']) {
  return (
    a.versionId === b.versionId &&
    a.firstPage === b.firstPage &&
    a.lastPage === b.lastPage &&
    !!a.quotation &&
    a.quotation === b.quotation
  )
}

function continues(previous: Analysis, next: Analysis) {
  if (samePassage(previous.from, next.to)) return true
  // A single argument can connect different quotes on one page. Never infer
  // this connection between independent messages about the same paper.
  return (
    previous.discussionId === next.discussionId &&
    previous.replyId === next.replyId &&
    previous.from.versionId === next.to.versionId &&
    previous.sources.from.status === 'match' &&
    next.sources.to.status === 'match' &&
    previous.sources.from.page === next.sources.to.page
  )
}

export async function traceImpact(
  db: Database,
  { paperId, claim, cursor, limit }: Input,
  analysis: SQL,
  assertions: SQL,
) {
  // A discussion can acquire its first comparison after its link was shared.
  // Resolve the passage independently of the current page of comparisons.
  const selected = claim
    ? (
        await db.execute<{
          id: string
          passage: Analysis['to']
          comparison: boolean
        }>(sql`
          with aliases as (${claimAliases(claim)})
          select a.claim_id as id, a.claim_id <> a.canonical_passage as comparison, ${passageJson('p')} - 'review' as passage
          from aliases a join passages p on p.id=a.canonical_passage
          where a.paper_id=${paperId} limit 1`)
      ).rows[0]
    : undefined
  const links: Analysis[] = []
  const visited = new Set<string>()
  // A shorter path can reach the right paper through the wrong passage.
  // Keep the comparison once and retry it when another passage is reached.
  const pending = new Set<Analysis>()
  let frontier: Step[] = []
  let anchor: Analysis | undefined
  let nextCursor: string | undefined
  let truncated = false
  for (let depth = 1; depth <= 6; depth++) {
    const direct = depth === 1
    const targets = direct
      ? [paperId]
      : [...new Set(frontier.map((step) => step.link.fromPaperId))]
    const capacity = direct ? limit : 100 - links.length
    const { rows } = await db.execute<Row>(sql`
      select ${analysis} as link, fp.title as "fromTitle", tp.title as "toTitle",
        array(select jsonb_build_object('replyId',recent.id,'body',recent.body)
          from (select rp.id,rp.body,rp.created_at from replies rp
            where rp.discussion_id=d.id and rp.parent_id is not distinct from m.reply_id
            order by rp.created_at desc,rp.id desc limit 3) recent
          order by recent.created_at,recent.id) as responses
      ${assertions}
      join papers fp on fp.id=fv.paper_id join papers tp on tp.id=tv.paper_id
      where tv.paper_id=any(${sql.param(targets)}::uuid[])
        ${direct && cursor ? sql`and r.id>${cursor}` : sql.empty()}
        and not(r.id=any(${sql.param([...visited])}::uuid[]))
      order by r.id limit ${capacity + 1}`)
    if (rows.length > capacity) {
      rows.pop()
      if (direct) nextCursor = rows.at(-1)?.link.id
      else truncated = true
    }
    if (direct) {
      anchor = claim
        ? rows.find(({ link }) => link.id === selected?.id)?.link
        : (
            rows.find(
              ({ link }) =>
                link.fromPaperId !== paperId && classify(link) === 'candidate',
            ) ?? rows[0]
          )?.link
    }
    const next: Step[] = []
    for (const link of pending) {
      if (!link.trace) continue
      const parent = frontier.find(
        (step) =>
          step.link.fromPaperId === link.toPaperId &&
          !step.path.includes(link.fromPaperId) &&
          continues(step.link, link),
      )
      if (!parent) continue
      link.trace = {
        ...link.trace,
        status: 'candidate',
        via: parent.link.id,
        depth,
      }
      next.push({ link, path: [...parent.path, link.fromPaperId] })
      pending.delete(link)
    }
    for (const { link, ...metadata } of rows) {
      const parents = frontier.filter(
        (step) => step.link.fromPaperId === link.toPaperId,
      )
      const parent = parents.find(
        (step) =>
          continues(step.link, link) && !step.path.includes(link.fromPaperId),
      )
      const via = parent ?? parents[0]
      const path = via?.path ?? [paperId]
      const relation = classify(link)
      let status = relation
      if (path.includes(link.fromPaperId)) status = 'cycle'
      else if (status === 'candidate') {
        if (
          direct &&
          anchor?.id !== link.id &&
          !(selected
            ? samePassage(selected.passage, link.to)
            : anchor && samePassage(anchor.to, link.to))
        )
          status = 'other'
        else if (!direct && !parent) status = 'unknown'
      }
      const entry = {
        ...link,
        trace: { ...metadata, status, depth, via: via?.link.id },
      }
      links.push(entry)
      if (!direct && !parent && relation === 'candidate') pending.add(entry)
      visited.add(link.id)
      if (status === 'candidate')
        next.push({ link, path: [...path, link.fromPaperId] })
    }
    if (!next.length) break
    if (depth === 6 || links.length >= 100) truncated = true
    if (truncated) break
    frontier = next
  }
  const reviews = await citationReviews(db, paperId, claim, anchor)
  return listLinks.response.parse({
    links: links.sort((a, b) => (a.trace?.depth ?? 0) - (b.trace?.depth ?? 0)),
    coverage: [],
    impact: {
      // fetchImpact follows the cursor until the selected comparison is present.
      claim: selected?.comparison ? anchor?.id : (selected?.id ?? anchor?.id),
      truncated,
      ...(reviews.length && { reviews }),
    },
    nextCursor,
  })
}
