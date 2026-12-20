import { useState } from 'react'
import { Button } from '../../atoms/button/index.tsx'
import { Link } from '../../atoms/link/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import type { Claim, Result } from '../../data.ts'
import { LoadState } from '../../molecules/load-state/index.tsx'
import { TextField } from '../../molecules/text-field/index.tsx'
import { pageUrl, type Relationships } from '../../reader.ts'
import css from './impact.module.css'

type Review = NonNullable<
  NonNullable<Relationships['impact']>['reviews']
>[number]
type Outcome = Review['checks'][number]['outcome']
type Comparison = Extract<Relationships['links'][number], { kind: 'analysis' }>
type Entry = {
  key: string
  source: string
  title: string
  outcome: Outcome
  href: string
  via?: Review['via']
  finding: string
  locator: string
  discussion: string
  fullText?: string | undefined
  quote?: string | undefined
  type: string
}
const groups = [
  [
    'repeats',
    'Repeats',
    'The source restates the claim. This alone does not show that its conclusions depend on it.',
  ],
  [
    'conclusion',
    'Conclusion affected',
    'A reviewer identified a conclusion that could change if the claim is wrong.',
  ],
  [
    'calculation',
    'Calculation',
    'The source uses the claim in a calculation. Check the inputs and the result.',
  ],
  [
    'relies',
    'Relies on it',
    'The source uses the claim to support an argument or decision.',
  ],
  [
    'mentions',
    'Mentions only',
    'The source mentions the claim without using it as evidence.',
  ],
  [
    'independent',
    'Independent support',
    'The source provides separate evidence for the claim.',
  ],
  [
    'unclear',
    'Unclear',
    'The available evidence does not establish how the source uses this claim.',
  ],
  [
    'other',
    'Other use',
    'The citation serves another purpose, such as background or a challenge.',
  ],
  [
    'screened',
    'Screened',
    'A text search found no match. Different wording could still carry the claim.',
  ],
] as const satisfies readonly [Outcome, string, string][]

function discussion(
  row: Pick<Review, 'discussionPaperId' | 'discussionId' | 'replyId'>,
) {
  return (
    '/papers/' +
    row.discussionPaperId +
    '?discussion=' +
    row.discussionId +
    (row.replyId ? '&reply=' + row.replyId + '#' + row.replyId : '#research')
  )
}

function classify(link: Comparison): Outcome {
  const status = link.trace?.status
  if (
    status === 'unknown' ||
    link.sources.from.status !== 'match' ||
    link.sources.to.status !== 'match'
  )
    return 'unclear'
  const role = link.relation.trim().toLowerCase()
  if (status === 'context')
    return role === 'mentions' || role === 'independent' ? role : 'other'
  if (status !== 'candidate') return 'other'
  switch (role) {
    case 'repeats':
    case 'relies':
    case 'calculation':
    case 'conclusion':
      return role
    case 'depends on':
    case 'relies on':
      return 'relies'
    default:
      return 'unclear'
  }
}

function entries(claim: Claim, data: Relationships) {
  const rows: Entry[] = []
  const path = new Set<string>()
  const selected = (passage: Claim['passage']) =>
    passage.versionId === claim.passage.versionId &&
    passage.firstPage === claim.passage.firstPage &&
    passage.lastPage === claim.passage.lastPage &&
    !!passage.quotation &&
    passage.quotation === claim.passage.quotation
  for (const link of data.links) {
    if (link.kind !== 'analysis' || !link.trace) continue
    const trace = link.trace
    if (trace.status === 'cycle' || trace.status === 'other') continue
    if (trace.depth === 1) {
      if (
        link.toPaperId !== claim.paperId ||
        (link.id !== claim.claimId && !selected(link.to))
      )
        continue
    } else if (!trace.via || !path.has(trace.via)) continue
    if (trace.status === 'candidate') path.add(link.id)
    rows.push({
      key: link.id,
      source: link.fromPaperId,
      title: trace.fromTitle,
      outcome: classify(link),
      type: 'Library paper',
      href: pageUrl({
        paperId: link.fromPaperId,
        version: link.from.versionId,
        page: link.from.firstPage,
      }),
      ...(trace.via && {
        via: {
          title: trace.toTitle,
          url: pageUrl({
            paperId: link.toPaperId,
            version: link.to.versionId,
            page: link.to.firstPage,
          }),
        },
      }),
      finding: link.explanation,
      locator: link.from.locator ?? 'Page ' + String(link.from.firstPage),
      discussion: discussion(link),
      quote: link.from.quotation,
    })
  }
  for (const review of data.impact?.reviews ?? []) {
    if (
      review.source.status !== 'match' ||
      review.paperId !== claim.paperId ||
      !selected(review.passage)
    )
      continue
    for (const check of review.checks) {
      rows.push({
        key: review.id + check.url,
        source: check.url,
        title: check.title,
        outcome: check.outcome,
        type: check.kind === 'web' ? 'Web page' : 'External paper',
        href: check.url,
        finding: check.finding,
        discussion: discussion(review),
        locator: check.locator,
        fullText: check.fullText,
        via: review.via,
      })
    }
  }
  return rows
}

function count(n: number, unit: string) {
  return String(n) + ' ' + unit + (n === 1 ? '' : 's')
}

export function Impact({
  claim,
  result,
}: {
  claim: Claim
  result: Result<Relationships>
}) {
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<Outcome | 'all'>('all')
  const [limit, setLimit] = useState(5)
  if (!('data' in result))
    return (
      <LoadState
        subject="citation checks"
        onRetry={'retry' in result ? result.retry : undefined}
      />
    )
  const rows = entries(claim, result.data)
  const paired = new Set(
    rows.filter((row) => row.type === 'Library paper').map((row) => row.source),
  )
  const external = new Set(
    rows.filter((row) => row.type !== 'Library paper').map((row) => row.source),
  )
  const query = search.trim().toLowerCase()
  const matches = rows.filter((row) =>
    [row.title, row.finding, row.locator, row.via?.title, row.quote, row.source]
      .join(' ')
      .toLowerCase()
      .includes(query),
  )
  const buckets = groups.map(([id, label, description]) => ({
    id,
    label,
    description,
    items: matches.filter((row) => row.outcome === id),
  }))
  const chosen = buckets.find((group) => group.id === filter)
  const shown = chosen?.items ?? buckets.flatMap((group) => group.items)
  const href =
    '/investigations?paper=' +
    claim.paperId +
    '&claim=' +
    claim.claimId +
    '#path'
  return (
    <div className={css.root}>
      <div className={css.line}>
        <Text variant="label">
          {count(rows.length, 'check')} · {count(paired.size, 'library paper')}{' '}
          · {count(external.size, 'external URL')}
        </Text>
        <Link href={href}>Trace the citation path</Link>
      </div>
      {(result.data.impact?.truncated || result.data.nextCursor) && (
        <Text>
          These counts cover only the visible part of the citation path.
        </Text>
      )}
      {!rows.length ? (
        <Text>No citation checks match this passage yet.</Text>
      ) : (
        <>
          <Text variant="caption">
            A source can appear on several paths. Counts include one check per
            comparison or citation path. A citation alone does not show that an
            error spread.
          </Text>
          <TextField
            label="Search citation checks"
            type="search"
            placeholder="Source, passage or finding"
            value={search}
            onChange={(event) => {
              setSearch(event.currentTarget.value)
              setLimit(5)
            }}
          />
          <div className={css.filters}>
            <Button
              variant="quiet"
              aria-pressed={filter === 'all'}
              onClick={() => {
                setFilter('all')
                setLimit(5)
              }}
            >
              All {matches.length}
            </Button>
            {buckets.map(({ id, label, items }) => (
              <Button
                key={id}
                variant="quiet"
                aria-pressed={filter === id}
                disabled={!items.length && filter !== id}
                onClick={() => {
                  setFilter(id)
                  setLimit(5)
                }}
              >
                {label} {items.length}
              </Button>
            ))}
          </div>
          <Text variant="caption">
            {chosen?.description ??
              'Checks are grouped by use, with repetitions first. Expand a finding to see the evidence.'}
          </Text>
          {!shown.length && (
            <div className={css.line}>
              <Text>No matching checks.</Text>
              <Button
                variant="secondary"
                onClick={() => {
                  setFilter('all')
                  setSearch('')
                  setLimit(5)
                }}
              >
                Clear filters
              </Button>
            </div>
          )}
          {shown.slice(0, limit).map((row) => (
            <details key={row.key} className={css.item}>
              <summary>
                <span className={css.meta}>
                  {groups.find((group) => group[0] === row.outcome)?.[1]} ·{' '}
                  {row.type}
                </span>
                <span className={css.title}>{row.title}</span>
              </summary>
              <div className={css.evidence}>
                {row.via && (
                  <Text variant="caption">
                    Via{' '}
                    <Link
                      href={row.via.url}
                      newTab={row.via.url.startsWith('https:')}
                    >
                      {row.via.title}
                    </Link>
                  </Text>
                )}
                <Text variant="label">{row.locator}</Text>
                {row.quote && <Text>“{row.quote}”</Text>}
                <Text>{row.finding}</Text>
                <div className={css.line}>
                  <Link href={row.href} newTab={row.href.startsWith('https:')}>
                    Open source
                  </Link>
                  {row.fullText && row.fullText !== row.href && (
                    <Link href={row.fullText} newTab>
                      Full text
                    </Link>
                  )}
                  <Link href={row.discussion}>Read discussion</Link>
                </div>
              </div>
            </details>
          ))}
          {shown.length > limit && (
            <div className={css.line}>
              <Button
                variant="secondary"
                onClick={() => {
                  setLimit(limit + 10)
                }}
              >
                Show {Math.min(10, shown.length - limit)} more
              </Button>
              <Text variant="caption">
                {limit} of {shown.length} checks
              </Text>
            </div>
          )}
        </>
      )}
    </div>
  )
}
