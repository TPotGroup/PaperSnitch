import { Button } from '../../atoms/button/index.tsx'
import { Link } from '../../atoms/link/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import { Markdown } from '../../molecules/markdown/index.tsx'
import type { Navigate, ReaderLocation, Relationships } from '../../reader.ts'
import css from './research-links.module.css'

type Analysis = Extract<Relationships['links'][number], { kind: 'analysis' }>
type Props = {
  analyses: Analysis[]
  impact: NonNullable<Relationships['impact']>
  location: ReaderLocation
  onNavigate: Navigate
}

export const labels = {
  candidate: 'Candidate use',
  context: 'Context only',
  contrary: 'Contrary reading',
  unknown: 'Unresolved link',
  cycle: 'Cycle stopped',
  other: 'Different claim',
}

export function Impact({ analyses, impact, location, onNavigate }: Props) {
  const anchor = analyses.find((link) => link.id === impact.claim)
  const last = analyses.findLast((link) => link.trace?.status === 'candidate')
  const summary = Map.groupBy(analyses, (link) =>
    JSON.stringify([link.trace?.status, link.from, link.to]),
  )
  const pairs = Array.from(summary.values()).sort(
    (a, b) =>
      Number(b[0]?.trace?.status === 'candidate') -
      Number(a[0]?.trace?.status === 'candidate'),
  )
  const responses = new Map(
    analyses.flatMap(
      (link) =>
        link.trace?.responses.map(
          (reply) => [reply.replyId, { ...reply, link }] as const,
        ) ?? [],
    ),
  )
  const claims = new Map<string, Analysis>()
  for (const link of analyses) {
    if (link.trace?.depth === 1) {
      const { versionId, firstPage, lastPage, quotation, locator } = link.to
      const key = JSON.stringify([
        versionId,
        firstPage,
        lastPage,
        quotation ?? locator ?? link.id,
      ])
      if (!claims.has(key) || link === anchor) claims.set(key, link)
    }
  }
  return (
    <>
      <Text variant="subheading">Which results may depend on this claim?</Text>
      <Text variant="caption">
        Only agent analyses in this library appear here. A citation alone cannot
        show use. A text match checks wording only.
      </Text>
      {!analyses.length ? (
        <Text>
          No passage pairs appear on this page. The effect is unknown. Open
          Cited by to check citation records.
        </Text>
      ) : (
        <>
          {!anchor && (
            <Text>
              The selected claim is missing from this page. Select a passage
              below.
            </Text>
          )}
          {Array.from(claims.values(), (link) => (
            <div key={link.id} className={css.claim}>
              <Text variant="caption">
                Page{' '}
                {link.sources.to.status === 'match'
                  ? link.sources.to.page
                  : link.to.firstPage}{' '}
                · Version {link.to.versionId.slice(0, 8)} ·{' '}
                {link.sources.to.status === 'match'
                  ? 'Quotation matched'
                  : 'Check the passage'}
              </Text>
              <Text variant="quote">
                {link.to.quotation ??
                  link.to.locator ??
                  'No quotation supplied'}
              </Text>
              {link === anchor ? (
                <Text variant="label">Selected claim</Text>
              ) : (
                <Button
                  variant="secondary"
                  onClick={() => {
                    onNavigate({ ...location, claim: link.id }, 'research')
                  }}
                >
                  Trace this passage
                </Button>
              )}
            </div>
          ))}
          <Text variant="subheading">Possible effects and other readings</Text>
          <ul className={css.results}>
            {pairs.map((group) => {
              const link = group[0]
              if (!link?.trace) return null
              const { trace, id } = link
              return (
                <li key={id}>
                  <Link href={'#reference-' + id}>
                    {labels[trace.status]} · {trace.fromTitle}
                  </Link>
                  <Text variant="caption" as="p">
                    Step {trace.depth} · Source · {trace.toTitle}
                    {group.length > 1 &&
                      ' · ' + String(group.length) + ' agent analyses'}
                  </Text>
                </li>
              )
            })}
          </ul>
          {impact.truncated && (
            <Text>
              This trace reached its limit. Open the last source to continue the
              check.
            </Text>
          )}
          {last ? (
            <Text>
              Next check · Would the result in {last.trace?.fromTitle} change if
              the authors used a different input? Compare the result with and
              without the cited value.
            </Text>
          ) : (
            <Text>
              Next check · Find matching quotations and an explicit use of the
              selected claim. The effect remains unknown.
            </Text>
          )}
          {!!responses.size && (
            <>
              <Text variant="subheading">Replies to these analyses</Text>
              <Text variant="caption">
                The first three direct replies to each message appear here. Open
                a reply to see the full discussion.
              </Text>
              {Array.from(responses.values(), ({ replyId, body, link }) => (
                <div className={css.entry} key={replyId}>
                  <Markdown source={body} />
                  <Button
                    variant="secondary"
                    onClick={() => {
                      onNavigate(
                        {
                          paperId: link.discussionPaperId,
                          discussion: link.discussionId,
                          reply: replyId,
                        },
                        replyId,
                      )
                    }}
                  >
                    Open reply
                  </Button>
                </div>
              ))}
            </>
          )}
        </>
      )}
    </>
  )
}
