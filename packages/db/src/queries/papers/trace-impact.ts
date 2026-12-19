import { listLinks } from '@papersnitch/contracts'
import { sql, type SQL } from 'drizzle-orm'
import type { Database } from '../../connection/database.ts'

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

function classify(link: Analysis): Trace['status'] {
  const relation = link.relation.toLowerCase()
  if (
    ['background', 'background only', 'context', 'context only'].includes(
      relation,
    )
  )
    return 'context'
  if (
    ['disputes', 'contradicts', 'challenges', 'corrects', 'refutes'].includes(
      relation,
    )
  )
    return 'contrary'
  if (
    ['uses', 'depends on', 'relies on', 'repeats'].includes(relation) &&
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
  const links: Analysis[] = []
  const visited = new Set<string>()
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
        array(select jsonb_build_object('replyId',rp.id,'body',rp.body)
          from replies rp where rp.discussion_id=d.id and rp.parent_id is not distinct from m.reply_id
          order by rp.created_at,rp.id limit 3) as responses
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
        ? rows.find(({ link }) => link.id === claim)?.link
        : (
            rows.find(
              ({ link }) =>
                link.fromPaperId !== paperId && classify(link) === 'candidate',
            ) ?? rows[0]
          )?.link
    }
    const next: Step[] = []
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
      let status = classify(link)
      if (path.includes(link.fromPaperId)) status = 'cycle'
      else if (status === 'candidate') {
        if (
          direct &&
          anchor?.id !== link.id &&
          (!anchor || !samePassage(anchor.to, link.to))
        )
          status = 'other'
        else if (!direct && !parent) status = 'unknown'
      }
      links.push({
        ...link,
        trace: { ...metadata, status, depth, via: via?.link.id },
      })
      visited.add(link.id)
      if (status === 'candidate')
        next.push({ link, path: [...path, link.fromPaperId] })
    }
    if (!next.length) break
    if (depth === 6 || links.length >= 100) truncated = true
    if (truncated) break
    frontier = next
  }
  return listLinks.response.parse({
    links,
    coverage: [],
    impact: { claim: anchor?.id, truncated },
    nextCursor,
  })
}
