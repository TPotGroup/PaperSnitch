import { Button } from '../../atoms/button/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import { Evidence } from '../../molecules/evidence/index.tsx'
import {
  maxSteps,
  type Navigate,
  type ReaderLocation,
  type Relationships,
} from '../../reader.ts'
import { Citations } from './citations.tsx'
import css from './research-links.module.css'

type Props = {
  location: ReaderLocation
  relationships: Relationships
  titles: Record<string, string>
  onNavigate: Navigate
}

export function ResearchLinks({
  location,
  relationships,
  titles,
  onNavigate,
}: Props) {
  const { coverage, links, groups } = relationships
  const { trail = [], links: direction, paperId } = location
  const context = {
    discussion: location.discussion,
    source: location.source,
    reply: location.reply,
  }
  const incoming = direction === 'incoming'
  const analyses = links.filter((item) => item.kind === 'analysis')
  const path = [
    ...trail,
    {
      paperId,
      version: location.version,
      page: location.page,
      excerpt: location.excerpt,
      links: direction,
      cursor: location.cursor,
      library: location.library,
    },
  ]
  const missing = coverage.filter((record) => !record.available)
  function reason(id: string) {
    if (id === paperId)
      return 'This record points to this paper. Check the source.'
    const index = path.findIndex((step) => step.paperId === id)
    if (index !== -1) return 'Already in path at step ' + String(index + 1)
    if (trail.length >= maxSteps) return 'Start a new path to continue.'
    return undefined
  }
  function follow(rowId: string, id: string, version?: string, page?: number) {
    const target = document.getElementById('reference-' + rowId)
    const row = {
      id: rowId,
      top: Math.round(target?.getBoundingClientRect().top ?? 0),
    }
    const next =
      id === paperId
        ? location
        : {
            paperId: id,
            links: direction,
            trail: [...trail, { ...path[trail.length], paperId, row }],
            ...context,
          }
    onNavigate({ ...next, version, page, excerpt: undefined }, 'reader')
  }
  return (
    <section className={css.links} aria-labelledby="links-title">
      <Text variant="heading" id="links-title">
        Research links
      </Text>
      {!!trail.length && (
        <nav aria-label="Paper path">
          <ol className={css.path}>
            {path.map((step, index) => (
              <li key={index}>
                {index === trail.length ? (
                  <Text variant="label">
                    {titles[step.paperId] ?? step.paperId}
                  </Text>
                ) : (
                  <Button
                    variant="quiet"
                    onClick={() => {
                      onNavigate(
                        {
                          ...step,
                          ...context,
                          links: step.links ?? direction,
                          trail: trail.slice(0, index),
                        },
                        step.row ? 'reference-' + step.row.id : 'research',
                      )
                    }}
                  >
                    {titles[step.paperId] ?? step.paperId}
                  </Button>
                )}
              </li>
            ))}
          </ol>
          <Button
            variant="quiet"
            onClick={() => {
              onNavigate({ ...location, trail: undefined }, 'research')
            }}
          >
            Start a new path
          </Button>
        </nav>
      )}
      <div className={css.options}>
        <Button
          aria-pressed={!incoming}
          variant={incoming ? 'secondary' : 'primary'}
          onClick={() => {
            onNavigate(
              {
                ...location,
                links: 'outgoing',
                cursor: incoming ? undefined : location.cursor,
              },
              'research',
            )
          }}
        >
          References
        </Button>
        <Button
          aria-pressed={incoming}
          variant={incoming ? 'primary' : 'secondary'}
          onClick={() => {
            onNavigate(
              {
                ...location,
                links: 'incoming',
                cursor: incoming ? location.cursor : undefined,
                library: undefined,
              },
              'research',
            )
          }}
        >
          Cited by
        </Button>
      </div>
      <Text variant="caption">
        {incoming
          ? 'Only citations found in this library appear here.'
          : !coverage.length
            ? 'Source coverage is unknown.'
            : missing.length
              ? 'Some sources have no reference data.'
              : 'The sources supplied reference data.'}
      </Text>
      {!incoming && !!coverage.length && (
        <details>
          <summary>Source coverage</summary>
          {coverage.map(({ versionId, source, available }, i) => (
            <Text as="p" variant="caption" key={i}>
              {source} · Version {versionId.slice(0, 8)} ·{' '}
              {available ? 'Available' : 'Unavailable'}
            </Text>
          ))}
        </details>
      )}
      <Text variant="subheading">Citation records</Text>
      {!incoming && (
        <div className={css.options}>
          <Button
            variant={location.library ? 'primary' : 'secondary'}
            aria-pressed={!!location.library}
            onClick={() => {
              onNavigate(
                {
                  ...location,
                  library: location.library ? undefined : true,
                  cursor: undefined,
                },
                'research',
              )
            }}
          >
            In this library
          </Button>
        </div>
      )}
      {groups && (
        <Text variant="caption">
          {groups.totalPapers} {incoming ? 'citing' : 'referenced'}{' '}
          {groups.totalPapers === 1 ? 'paper' : 'papers'} in this library ·
          Results page {groups.page}
        </Text>
      )}
      <Citations
        relationships={relationships}
        incoming={incoming}
        titles={titles}
        reason={reason}
        follow={follow}
      />
      <Text variant="subheading">Agent analyses</Text>
      {!analyses.length && (
        <Text variant="caption">No agent analyses on this page.</Text>
      )}
      {analyses.map(
        ({
          id,
          fromPaperId,
          toPaperId,
          from,
          to,
          relation,
          explanation,
          sources,
          discussionId,
          replyId,
        }) => (
          <article
            key={id}
            id={'reference-' + id}
            tabIndex={-1}
            className={css.entry}
          >
            <Evidence
              evidence={{
                passages: [],
                analyses: [
                  {
                    from: { ...from, paperId: fromPaperId },
                    to: { ...to, paperId: toPaperId },
                    relation,
                    explanation,
                    sources,
                  },
                ],
              }}
              titles={titles}
              unavailable={(id) => (id === paperId ? undefined : reason(id))}
              onOpen={(passage) => {
                follow(
                  id,
                  passage.paperId,
                  passage.versionId,
                  passage.firstPage,
                )
              }}
            />
            <Button
              variant="secondary"
              onClick={() => {
                onNavigate(
                  {
                    ...location,
                    links: undefined,
                    cursor: undefined,
                    source: undefined,
                    discussion: discussionId,
                    reply: replyId ?? undefined,
                  },
                  replyId ?? 'research',
                )
              }}
            >
              Open discussion
            </Button>
          </article>
        ),
      )}
    </section>
  )
}
