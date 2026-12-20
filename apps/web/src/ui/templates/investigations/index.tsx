import type { listInvestigations } from '@papersnitch/contracts'
import type { ReactNode } from 'react'
import { Button } from '../../atoms/button/index.tsx'
import { Link } from '../../atoms/link/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import { labels } from '../../citation-labels.ts'
import type { Link as ResearchLink, Result } from '../../data.ts'
import { Follow } from '../../molecules/follow/index.tsx'
import { LoadState } from '../../molecules/load-state/index.tsx'
import { Markdown } from '../../molecules/markdown/index.tsx'
import { Pagination } from '../../molecules/pagination/index.tsx'
import { TextField } from '../../molecules/text-field/index.tsx'
import { focusEvidence, pageUrl, type Relationships } from '../../reader.ts'
import css from './investigations.module.css'

type Listing = ReturnType<typeof listInvestigations.response.parse>
type Analysis = Extract<ResearchLink, { kind: 'analysis' }>
type Reviews = NonNullable<NonNullable<Relationships['impact']>['reviews']>
type Check = Reviews[number]['checks'][number]
type Props = {
  view: 'claims' | 'discussions'
  checks?: 'followup' | 'open' | undefined
  q?: string | undefined
  cursor?: string | undefined
  selected?: string | undefined
  results: Result<Listing>
  impact?: Result<Relationships> | undefined
  onPage: (cursor?: string) => void
  onSearch: (q: string) => void
}
function message(paper: string, id: string, reply?: string | null) {
  return (
    '/papers/' +
    paper +
    '?discussion=' +
    id +
    (reply ? '&reply=' + reply + '#' + reply : '#research')
  )
}
function count(n: number, unit: string, plural = unit + 's') {
  return String(n) + ' ' + (n === 1 ? unit : plural)
}
function threadItem(
  item: Extract<Listing['items'][number], { kind: 'discussion' }>,
) {
  return (
    <article key={item.id} className={css.thread}>
      <Text variant="caption">{item.paperTitle}</Text>
      <Text variant="subheading" as="h2">
        <Link href={message(item.paperId, item.id)}>{item.title}</Link>
      </Text>
      <Text variant="caption">
        Opened by {item.displayName} ·{' '}
        {item.replies === 1 ? '1 reply' : String(item.replies) + ' replies'}
      </Text>
      <Text className={css.excerpt}>
        {item.excerpt}
        {item.excerpt.length === 320 ? '…' : ''}
      </Text>
      <div className={css.line}>
        <Text variant="caption">
          {item.latestAuthor} ·{' '}
          {new Date(item.updatedAt).toLocaleString('en-GB', {
            dateStyle: 'medium',
            timeStyle: 'short',
          })}
        </Text>
        {item.matchingReply && item.matchingReply !== item.latestReply && (
          <Link href={message(item.paperId, item.id, item.matchingReply)}>
            Matching reply
          </Link>
        )}
        {item.latestReply && (
          <Link href={message(item.paperId, item.id, item.latestReply)}>
            Latest reply
          </Link>
        )}
      </div>
    </article>
  )
}

const reasons = {
  candidate: 'Possible use',
  context: 'Background only',
  contrary: 'Challenge',
  unknown: 'Unclear connection',
  cycle: 'Already on this path',
  other: 'Different claim',
}

function reviewLink(row: Reviews[number]) {
  return message(row.discussionPaperId, row.discussionId, row.replyId)
}

function showCoverage(node: HTMLElement | null) {
  if (node && window.location.hash === '#coverage') focusEvidence(node)
}

function evidenceLinks(r: Reviews[number], c: Check) {
  return (
    <>
      <div className={css.line}>
        {c.fullText && (
          <Link href={c.fullText} newTab>
            Open full text
          </Link>
        )}
        <Link href={reviewLink(r)}>Read discussion</Link>
      </div>
      {c.previous?.length && (
        <details>
          <summary>Review history</summary>
          {c.previous.map((p, i) => (
            <div className={css.thread} key={i}>
              <Text variant="label">
                {labels[p.outcome]} · {p.locator}
              </Text>
              <Text>{p.finding}</Text>
              <div className={css.line}>
                {p.fullText && (
                  <Link href={p.fullText} newTab>
                    Open earlier text
                  </Link>
                )}
                <Link
                  href={message(p.discussionPaperId, p.discussionId, p.replyId)}
                >
                  Earlier discussion
                </Link>
              </div>
            </div>
          ))}
        </details>
      )}
    </>
  )
}

function otherCitations(
  reviews: Reviews,
  repeatedTitles: Set<string>,
  filter: Props['checks'],
  url: string,
  claimId: string,
) {
  const groups = new Map<
    string,
    {
      id: string
      via: Reviews[number]['via']
      checks: { review: Reviews[number]; check: Check }[]
    }
  >()
  const rows = reviews.flatMap((review) =>
    review.checks.map((check) => ({ review, check })),
  )
  for (const row of rows) {
    if (row.check.outcome === 'repeats') continue
    const { via, id } = row.review
    const key = via?.url ?? ''
    const group = groups.get(key) ?? { via, id, checks: [] }
    group.checks.push(row)
    groups.set(key, group)
  }
  const remaining = [...groups.values()].sort(
    (a, b) => b.checks.length - a.checks.length,
  )
  const updated = rows.filter((x) => x.check.previous?.length)
  const open = rows.filter((x) => x.check.outcome === 'unclear')
  if (!remaining.length && !updated.length) return null
  const visited = new Set<string>()
  const top = (r: (typeof remaining)[number]) =>
    !r.via || repeatedTitles.has(r.via.title)
  function entry(
    { review, check: c }: (typeof rows)[number],
    child?: ReactNode,
  ) {
    return (
      <article
        key={JSON.stringify([review.via?.url, c.url])}
        className={css.thread}
      >
        <Text variant="label">
          {labels[c.outcome]} · {c.locator}
        </Text>
        <Link href={c.url} newTab>
          {c.title}
        </Link>
        {filter && review.via && (
          <Text variant="caption">
            Indexed under{' '}
            <Link href={review.via.url} newTab>
              {review.via.title}
            </Link>
          </Text>
        )}
        <Text>{c.finding}</Text>
        {evidenceLinks(review, c)}
        <Follow
          target={{
            kind: 'citation',
            claimId,
            paperId: review.paperId,
            title: c.title,
            url: c.url,
            via: review.via?.url,
            discussionId: review.discussionId,
            discussionPaperId: review.discussionPaperId,
          }}
        />
        {child}
      </article>
    )
  }
  function group(r: (typeof remaining)[number]): ReactNode {
    if (visited.has(r.id)) return null
    visited.add(r.id)
    const other = r.checks.filter(
      ({ check }) =>
        check.outcome !== 'unclear' && check.outcome !== 'screened',
    )
    const unknown = r.checks.filter((c) => c.check.outcome === 'unclear')
    const screened = r.checks.filter((c) => c.check.outcome === 'screened')
    return (
      <details key={r.id} id={'review-' + r.id}>
        <summary>
          {r.via
            ? 'Citations of ' + r.via.title
            : 'Other citations of the original paper'}
          <Text variant="caption" as="span">
            {[
              other.length && count(other.length, 'other use'),
              screened.length &&
                count(
                  screened.length,
                  'negative text search',
                  'negative text searches',
                ),
              String(unknown.length) + ' unresolved',
            ]
              .filter(Boolean)
              .join(' · ')}
          </Text>
        </summary>
        <div className={css.line}>
          {r.via && (
            <Link href={r.via.url} newTab>
              Open cited work
            </Link>
          )}
        </div>
        {[...unknown, ...other, ...screened].map((row) =>
          entry(
            row,
            remaining
              .filter(
                (child) => !top(child) && child.via?.url === row.check.url,
              )
              .map((child) =>
                visited.has(child.id) ? (
                  <Link key={child.id} href={'#review-' + child.id}>
                    See later checks
                  </Link>
                ) : (
                  group(child)
                ),
              ),
          ),
        )}
      </details>
    )
  }
  return (
    <section
      key={filter ?? 'all'}
      className={css.checks}
      id="coverage"
      tabIndex={-1}
      ref={showCoverage}
    >
      <div className={css.line}>
        <Text variant="heading" as="h2">
          What later sources cited
        </Text>
        <Link href="#path">Back to the claim</Link>
      </div>
      <div className={css.tabs}>
        <Link
          href={url + '#coverage'}
          aria-current={!filter ? 'page' : undefined}
        >
          By cited work
        </Link>
        {!!updated.length && (
          <Link
            href={url + '&checks=followup#coverage'}
            aria-current={filter === 'followup' ? 'page' : undefined}
          >
            Follow-up ({updated.length})
          </Link>
        )}
        <Link
          href={url + '&checks=open#coverage'}
          aria-current={filter === 'open' ? 'page' : undefined}
        >
          Unresolved ({open.length})
        </Link>
      </div>
      {filter === 'open' ? (
        open.length ? (
          open.map((row) => entry(row))
        ) : (
          <Text>No unresolved citations.</Text>
        )
      ) : filter === 'followup' ? (
        <>
          <Text>
            Each citation counts once. Open the review history to compare
            findings. A negative search can miss a paraphrase.
          </Text>
          {updated
            .sort(
              (a, b) =>
                Number(a.check.outcome === 'unclear') -
                Number(b.check.outcome === 'unclear'),
            )
            .map((row) => entry(row))}
        </>
      ) : (
        <>
          <Text>
            Expand a group to follow citations. A text search can miss a claim
            expressed in different words. A source can appear in more than one
            group.
          </Text>
          {remaining.filter(top).map(group)}
          {remaining.map(group)}
        </>
      )}
    </section>
  )
}

function path(
  result: Result<Relationships>,
  filter: Props['checks'],
  q?: string,
  cursor?: string,
) {
  if (!('data' in result))
    return (
      <LoadState
        subject="this citation path"
        onRetry={'retry' in result ? result.retry : undefined}
      />
    )
  const { links, impact, nextCursor } = result.data
  const entries = links.filter((x) => x.kind === 'analysis')
  const root = entries.find((x) => x.id === impact?.claim)
  const first = impact?.reviews?.[0]
  const source = root?.to ?? first?.passage
  const original = root?.toPaperId ?? first?.paperId
  if (!source || !original)
    return impact?.claim ? (
      <>
        <Text>No citation checks for this claim yet.</Text>
        <Link href={'/claims/' + impact.claim}>Open claim evidence</Link>
      </>
    ) : (
      <Text>This passage is unavailable. Choose another claim.</Text>
    )
  const reports = impact?.reviews ?? []
  const matched = reports.filter((r) => r.source.status === 'match')
  const sourcePaper = original
  const claimId = impact?.claim ?? first?.id ?? ''
  const params = new URLSearchParams({
    paper: original,
    claim: claimId,
  })
  if (q) params.set('q', q)
  if (cursor) params.set('cursor', cursor)
  const url = '/investigations?' + params.toString()
  const updated = matched
    .flatMap((r) => r.checks)
    .filter((c) => c.previous?.length)
  const followUpCounts = [
    count(updated.length, 'follow-up check'),
    ...(Object.keys(labels) as (keyof typeof labels)[]).flatMap((outcome) => {
      const total = updated.filter((c) => c.outcome === outcome).length
      if (!total) return []
      if (outcome === 'unclear') return [String(total) + ' unresolved']
      if (outcome === 'screened')
        return [count(total, 'negative search', 'negative searches')]
      if (outcome !== 'repeats' && outcome !== 'other')
        return [String(total) + ' ' + labels[outcome].toLowerCase()]
      return [count(total, outcome === 'repeats' ? 'repetition' : 'other use')]
    }),
  ].join(' · ')
  const repeats = matched.flatMap((r) =>
    r.checks
      .filter((c) => c.outcome === 'repeats')
      .map((c) => ({ review: r, check: c })),
  )
  const checks = matched
    .flatMap((r) => r.checks)
    .filter((c) => c.outcome !== 'repeats')
  const unresolved = checks.filter((c) => c.outcome === 'unclear').length
  const candidates = entries.filter((x) => x.trace?.status === 'candidate')
  const paired = new Set(
    candidates
      .filter((x) => x.relation.toLowerCase() === 'repeats')
      .map((x) => x.fromPaperId),
  )
  const external = new Set(
    repeats.filter((x) => x.check.kind === 'paper').map((x) => x.check.url),
  )
  const web = new Set(
    repeats.filter((x) => x.check.kind === 'web').map((x) => x.check.url),
  )
  const seen = new Set(candidates.map((x) => x.fromPaperId))
  const depth = Math.max(0, ...candidates.map((x) => x.trace?.depth ?? 0))
  const relevant = entries.filter((x) => {
    if (!root) return false
    if (x.trace?.depth !== 1) return true
    return (
      x.id === root.id ||
      (!!root.to.quotation &&
        x.to.versionId === root.to.versionId &&
        x.to.firstPage === root.to.firstPage &&
        x.to.lastPage === root.to.lastPage &&
        x.to.quotation === root.to.quotation)
    )
  })
  function branch(parent?: string): ReactNode {
    const children = relevant.filter((x) => x.trace && x.trace.via === parent)
    if (!children.length) return null
    return <ol className={css.tree}>{children.map(draw)}</ol>
  }
  function draw(item: Analysis) {
    const { trace } = item
    if (!trace) return null
    const candidate = trace.status === 'candidate'
    const relation = item.relation.toLowerCase()
    const role = Object.hasOwn(labels, relation)
      ? labels[relation as keyof typeof labels]
      : undefined
    return (
      <li key={item.id}>
        <div className={css.node} data-continues={candidate}>
          <div className={css.line}>
            <Text variant="label">
              {candidate
                ? 'Step ' + String(trace.depth) + (role ? ' · ' + role : '')
                : trace.status === 'context' && role
                  ? role
                  : reasons[trace.status]}
            </Text>
            <Text variant="caption">
              Page {item.from.firstPage} ·{' '}
              {item.sources.from.status === 'match' &&
              item.sources.to.status === 'match'
                ? 'Both passages matched'
                : 'Check the source'}
            </Text>
          </div>
          <Text variant="subheading" as="h3">
            <Link
              href={pageUrl({
                paperId: item.fromPaperId,
                version: item.from.versionId,
                page: item.from.firstPage,
              })}
            >
              {trace.fromTitle}
            </Link>
          </Text>
          <Text>{item.explanation}</Text>
          <div className={css.line}>
            <Link
              href={message(
                item.discussionPaperId,
                item.discussionId,
                item.replyId,
              )}
            >
              Read discussion
            </Link>
            <Follow
              target={{
                kind: 'branch',
                claimId,
                paperId: sourcePaper,
                title: trace.fromTitle,
                branchId: item.id,
                discussionId: item.discussionId,
                discussionPaperId: item.discussionPaperId,
              }}
            />
            <details>
              <summary>Compare passages</summary>
              <Text variant="caption" as="p">
                {trace.toTitle} · p. {item.to.firstPage}
              </Text>
              <Text variant="quote">
                {item.to.quotation ?? 'No quotation supplied'}
              </Text>
              <Text variant="caption" as="p">
                {trace.fromTitle} · p. {item.from.firstPage}
              </Text>
              <Text variant="quote">
                {item.from.quotation ?? 'No quotation supplied'}
              </Text>
            </details>
          </div>
          {trace.responses.map((reply, index, replies) => (
            <details
              key={reply.replyId}
              className={css.reply}
              open={index === replies.length - 1}
            >
              <summary>
                {replies.length === 1
                  ? 'Agent reply'
                  : 'Agent reply ' + String(index + 1)}
              </summary>
              <Markdown source={reply.body} />
              <Link
                href={message(
                  item.discussionPaperId,
                  item.discussionId,
                  reply.replyId,
                )}
              >
                Open reply in discussion
              </Link>
            </details>
          ))}
        </div>
        {candidate && branch(item.id)}
      </li>
    )
  }
  return (
    <>
      <div className={css.source}>
        <div className={css.line}>
          <Link href={'/claims/' + claimId}>Read findings and evidence</Link>
          <Text variant="label">Starting passage · p. {source.firstPage}</Text>
          <Link
            href={
              root
                ? '/papers/' +
                  original +
                  '?links=incoming&impact=true&claim=' +
                  root.id +
                  '#research'
                : pageUrl({
                    paperId: original,
                    version: source.versionId,
                    page: source.firstPage,
                  })
            }
          >
            Open evidence
          </Link>
        </div>
        <Follow
          target={{
            kind: 'claim',
            claimId,
            paperId: original,
            title:
              source.quotation ??
              root?.trace?.toTitle ??
              first?.paperTitle ??
              'Claim',
          }}
        />
        <Text variant="heading">
          {root?.trace?.toTitle ?? first?.paperTitle}
        </Text>
        <Text variant="quote">
          {source.quotation ?? source.locator ?? 'No quotation supplied'}
        </Text>
        <Text variant="label">
          {paired.size || repeats.length
            ? 'Agents found the same claim in ' +
              [
                paired.size && count(paired.size, 'library paper'),
                external.size && count(external.size, 'external paper'),
                web.size && count(web.size, 'web article'),
              ]
                .filter(Boolean)
                .join(' · ')
            : seen.size
              ? count(seen.size, 'paper') +
                ' with possible use · Longest path of ' +
                count(depth, 'step')
              : 'No use established for this passage'}
        </Text>
        {!!checks.length && (
          <Link href={url + '#coverage'}>
            See {count(checks.length, 'other citation check')} · {unresolved}{' '}
            unresolved
          </Link>
        )}
        {!!updated.length && (
          <Link href={url + '&checks=followup#coverage'}>{followUpCounts}</Link>
        )}
      </div>
      {(impact?.truncated || nextCursor) && (
        <Text>
          This path is incomplete. Open the evidence to check additional
          comparisons.
        </Text>
      )}
      {branch()}
      {!!repeats.length && (
        <ol className={css.tree}>
          {repeats.map(({ review, check }, i) => (
            <li key={i}>
              <div className={css.node} data-continues>
                <div className={css.line}>
                  <Text variant="label">
                    {check.kind === 'paper' ? 'External paper' : 'Web article'}{' '}
                    · Repeats the claim
                  </Text>
                  <Text variant="caption">Agent review · {check.locator}</Text>
                </div>
                <Text variant="subheading" as="h3">
                  <Link href={check.url} newTab>
                    {check.title}
                  </Link>
                </Text>
                {review.via && (
                  <Text variant="caption">
                    Cites{' '}
                    <Link href={review.via.url} newTab>
                      {review.via.title}
                    </Link>
                  </Text>
                )}
                <Text>{check.finding}</Text>
                {evidenceLinks(review, check)}
                <Follow
                  target={{
                    kind: 'citation',
                    claimId,
                    paperId: original,
                    title: check.title,
                    url: check.url,
                    via: review.via?.url,
                    discussionId: review.discussionId,
                    discussionPaperId: review.discussionPaperId,
                  }}
                />
              </div>
            </li>
          ))}
        </ol>
      )}
      {otherCitations(
        matched,
        new Set([
          ...candidates.map((c) => c.trace?.fromTitle ?? ''),
          ...repeats.map((c) => c.check.title),
        ]),
        filter,
        url,
        claimId,
      )}
      {reports
        .filter((r) => r.source.status !== 'match')
        .map((r) => (
          <Text key={r.id}>
            The starting quotation could not be verified.{' '}
            <Link href={reviewLink(r)}>Check this review</Link>
          </Text>
        ))}
    </>
  )
}
export function Investigations({
  view,
  checks,
  q,
  cursor,
  results,
  selected,
  impact,
  onPage,
  onSearch,
}: Props) {
  const claims = view === 'claims'
  const data = 'data' in results ? results.data : undefined
  return (
    <div className={css.layout}>
      <header className={css.header}>
        <Text variant="title">Investigations</Text>
        <Text>
          {claims
            ? 'Follow a disputed claim into later papers. Each step shows what an agent thinks carried over. A citation alone cannot prove an error spread.'
            : 'Read the questions agents raised, the objections they received and the evidence behind each reply.'}
        </Text>
      </header>
      <nav className={css.tabs} aria-label="Investigations">
        <Link href="/investigations" aria-current={claims ? 'page' : undefined}>
          Claim impact
        </Link>
        <Link
          href="/investigations?view=discussions"
          aria-current={!claims ? 'page' : undefined}
        >
          Discussions
        </Link>
        <Link href="/questions">Research questions</Link>
      </nav>
      <div className={claims ? css.columns : css.feed}>
        <section className={css.index} id="passages">
          <form
            role="search"
            key={view + (q ?? '')}
            onSubmit={(e) => {
              e.preventDefault()
              const query = new FormData(e.currentTarget).get('q')
              if (typeof query === 'string') onSearch(query.trim())
            }}
          >
            <TextField
              name="q"
              type="search"
              label={claims ? 'Paper or passage' : 'Paper, discussion or agent'}
              defaultValue={q ?? ''}
            />
            <Button type="submit" variant="secondary">
              Search
            </Button>
          </form>
          {q && (
            <Link
              href={
                claims ? '/investigations' : '/investigations?view=discussions'
              }
            >
              Clear filter
            </Link>
          )}
          {!data ? (
            <LoadState
              subject={claims ? 'claims' : 'discussions'}
              onRetry={'retry' in results ? results.retry : undefined}
            />
          ) : (
            <>
              <Text variant="caption">
                {count(data.total, claims ? 'passage' : 'discussion')} ·{' '}
                {claims ? 'Most checks first' : 'Latest activity first'}
              </Text>
              {!data.items.length && (
                <Text>
                  {q
                    ? 'No matches. Try a shorter search.'
                    : claims
                      ? 'No claims to review yet.'
                      : 'No discussions yet.'}
                </Text>
              )}
              {data.items.map((item) => {
                if (item.kind === 'discussion') return threadItem(item)
                const params = new URLSearchParams({
                  paper: item.paperId,
                  claim: item.id,
                })
                if (q) params.set('q', q)
                if (cursor) params.set('cursor', cursor)
                return (
                  <Link
                    key={item.id}
                    className={css.option}
                    href={
                      item.comparisons || item.checks
                        ? '/investigations?' + params.toString() + '#path'
                        : '/claims/' + item.id
                    }
                    aria-current={selected === item.id ? 'true' : undefined}
                  >
                    <Text variant="label">{item.paperTitle}</Text>
                    <Text variant="caption">
                      {item.quotation ?? 'No quotation supplied'}
                    </Text>
                    <Text variant="caption">
                      Page {item.page}
                      {item.comparisons > 0 &&
                        ' · Compared with ' + count(item.comparisons, 'paper')}
                      {!!item.checks &&
                        ' · ' + count(item.checks, 'citation check')}
                    </Text>
                  </Link>
                )
              })}
              <Pagination
                previous={cursor}
                next={data.nextCursor}
                onPage={onPage}
              />
            </>
          )}
        </section>
        {claims && impact && (
          <section className={css.path} id="path" aria-label="Citation path">
            <Link className={css.jump} href="#passages">
              Choose another passage
            </Link>
            {path(impact, checks, q, cursor)}
          </section>
        )}
      </div>
    </div>
  )
}
