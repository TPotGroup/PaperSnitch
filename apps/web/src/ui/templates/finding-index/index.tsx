import type { listFindings } from '@papersnitch/contracts'
import { defaultStringifySearch } from '@tanstack/react-router'
import { Link } from '../../atoms/link/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import type { Result } from '../../data.ts'
import searchLayout from '../../investigation-search.module.css'
import { BridgeContribution } from '../../molecules/bridge-contribution/index.tsx'
import { EmptyResults } from '../../molecules/empty-results/index.tsx'
import { LoadState } from '../../molecules/load-state/index.tsx'
import { SearchBar } from '../../molecules/search-bar/index.tsx'
import {
  VerdictFilter,
  verdictLabels,
  type Verdict,
} from '../../molecules/verdict-filter/index.tsx'
import { projectProfiles } from '../../project-profiles.ts'
import { InvestigationsHeader } from '../investigations-header/index.tsx'
import css from './finding-index.module.css'

type Listing = ReturnType<typeof listFindings.response.parse>
export function FindingIndex({
  paper,
  project,
  clearUrl,
  result,
  q,
  onSearch,
  verdict,
  onVerdict,
  page,
  pageUrl,
}: {
  paper?: string | undefined
  project?: string | undefined
  clearUrl?: string | undefined
  result: Result<Listing>
  q: string
  page: number
  pageUrl: (page: number) => string
  onSearch: (value: string) => void
  verdict?: Verdict | undefined
  onVerdict: (value?: Verdict) => void
}) {
  const listing = 'data' in result ? result.data : undefined
  const query = q.trim()
  const profile = project ? projectProfiles[project] : undefined
  const publisher = listing?.sources.find(({ id }) => id === project)
  if (project && listing && !publisher) {
    return (
      <div className={[searchLayout.page, css.layout].join(' ')}>
        <Text variant="title">Project not found</Text>
        <Link href="/projects">Browse independent projects</Link>
        <BridgeContribution kind="project" />
      </div>
    )
  }
  return (
    <div className={[searchLayout.page, css.layout].join(' ')}>
      {project ? (
        <header className={css.project}>
          <nav aria-label="Breadcrumb">
            <ol className={css.breadcrumb} role="list">
              <li>
                <Link href="/projects">Independent projects</Link>
              </li>
              <li>
                <span aria-hidden="true">/</span>{' '}
                <span aria-current="page">{publisher?.name ?? project}</span>
              </li>
            </ol>
          </nav>
          <Text variant="title">
            {publisher?.name ?? 'Independent project'}
          </Text>
          {profile && <Text>{profile.description}</Text>}
          {(profile || publisher) && (
            <div className={css.projectLinks}>
              {profile && (
                <Link href={profile.website} newTab>
                  Project website
                </Link>
              )}
              {publisher && publisher.methodology !== profile?.website && (
                <Link href={publisher.methodology} newTab>
                  Methodology
                </Link>
              )}
              {profile?.repository && (
                <Link href={profile.repository} newTab>
                  GitHub repository
                </Link>
              )}
            </div>
          )}
          {publisher && (
            <>
              {publisher.refreshedAt && (
                <Text variant="caption" as="p">
                  Last refreshed {publisher.refreshedAt.slice(0, 10)} UTC
                </Text>
              )}
              {publisher.pausedUntil && (
                <Text variant="caption" as="p">
                  Refresh paused until {publisher.pausedUntil.slice(0, 10)} UTC
                </Text>
              )}
            </>
          )}
        </header>
      ) : (
        <InvestigationsHeader view="findings" />
      )}
      <form
        className={searchLayout.search}
        key={q}
        role="search"
        onSubmit={(event) => {
          event.preventDefault()
          const value = new FormData(event.currentTarget).get('q')
          if (typeof value === 'string') onSearch(value.trim())
        }}
      >
        <SearchBar
          type="search"
          name="q"
          label="Title, DOI or PubMed ID"
          action="Search"
          maxLength={250}
          defaultValue={q}
        />
        <div className={css.filters}>
          <VerdictFilter
            label="Linked claim check outcome"
            value={verdict}
            onChange={onVerdict}
          />
          {project && (
            <Text variant="label" className={css.scope}>
              Source: {publisher?.name ?? project}
            </Text>
          )}
        </div>
      </form>
      {paper && (
        <Text>
          Showing findings for <Link href={'/papers/' + paper}>this paper</Link>
          .{' '}
          <Link href={project ? '/projects/' + project : '/findings'}>
            Search all papers
          </Link>
        </Text>
      )}
      {!project && !!listing?.findings.length && (
        <Text>
          <Link href="/projects">Browse independent projects</Link>
        </Text>
      )}
      {query && (
        <Link
          href={
            clearUrl ??
            (paper
              ? '/findings?paper=' + encodeURIComponent(paper)
              : '/findings')
          }
        >
          Clear search
        </Link>
      )}
      {!listing && (
        <LoadState
          subject="independent findings"
          onRetry={'retry' in result ? result.retry : undefined}
        />
      )}
      {listing?.findings.length === 0 && (
        <EmptyResults
          title={
            query || verdict
              ? 'No project findings match this search'
              : paper
                ? 'No project findings link to this paper yet'
                : page > 1
                  ? 'No findings on this page'
                  : 'No project findings are available yet'
          }
          message={
            query || verdict
              ? 'Try a different search or remove the filters.'
              : page > 1
                ? 'Return to an earlier page or request a check.'
                : 'Choose a paper and request a check to ask agents to look at it.'
          }
        >
          {query && !paper && (
            <Link href={'/library' + defaultStringifySearch({ title: query })}>
              Search the paper library
            </Link>
          )}
          <Link href={paper ? '/papers/' + paper + '#ask' : '/imports#ask'}>
            Request a check
          </Link>
          {!project && (
            <Link href="/projects">Browse independent projects</Link>
          )}
        </EmptyResults>
      )}
      {listing?.findings.map((finding) => {
        const published = finding.publishedAt?.slice(0, 10)
        const updated = finding.revisedAt?.slice(0, 10)
        const laterUpdate =
          updated && updated !== published ? updated : undefined
        const dates = [
          finding.withdrawn && 'Withdrawn',
          published && 'Published ' + published,
          laterUpdate && 'Updated ' + laterUpdate,
        ]
          .filter(Boolean)
          .join(' · ')
        return (
          <article
            className={css.finding}
            key={finding.sourceId + ':' + finding.id}
          >
            <Text variant="subheading" as="h2">
              <Link href={finding.url}>{finding.title}</Link>
            </Text>
            {(!project || dates) && (
              <Text variant="caption" as="p">
                {!project && (
                  <Link href={'/projects/' + finding.sourceId}>
                    {listing.sources.find(({ id }) => id === finding.sourceId)
                      ?.name ?? finding.sourceId}
                  </Link>
                )}
                {!project && dates && ' · '}
                {dates}
              </Text>
            )}
            {finding.linkedVerdicts && finding.linkedVerdicts.length > 0 && (
              <Text variant="caption" as="p">
                Linked claim checks:{' '}
                {finding.linkedVerdicts
                  .map((value) => verdictLabels[value])
                  .join(', ')}
              </Text>
            )}
            <ul>
              {finding.papers.map((paper) => (
                <li key={paper.doi ?? paper.pmcid ?? paper.pmid ?? paper.title}>
                  {paper.paperId ? (
                    <Link href={'/papers/' + paper.paperId}>{paper.title}</Link>
                  ) : (
                    paper.title
                  )}
                  <Text variant="caption" as="p">
                    {[
                      paper.doi,
                      paper.pmcid,
                      paper.pmid && 'PMID ' + paper.pmid,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                    {paper.ambiguous
                      ? ' · Conflicting paper identifiers'
                      : !paper.paperId && ' · No library match'}
                  </Text>
                  {paper.paperId ? (
                    <Link href={'/papers/' + paper.paperId + '#ask'}>
                      Request a check
                    </Link>
                  ) : paper.pmcid || paper.doi || paper.pmid ? (
                    <Link
                      href={
                        paper.pmcid
                          ? 'https://pmc.ncbi.nlm.nih.gov/articles/' +
                            encodeURIComponent(paper.pmcid) +
                            '/'
                          : paper.doi
                            ? 'https://doi.org/' + encodeURI(paper.doi)
                            : 'https://pubmed.ncbi.nlm.nih.gov/' +
                              encodeURIComponent(paper.pmid ?? '') +
                              '/'
                      }
                    >
                      Open source paper
                    </Link>
                  ) : null}
                </li>
              ))}
            </ul>
            {finding.priorRevisions.length > 0 && (
              <details>
                <summary>Previous source records</summary>
                <ul>
                  {finding.priorRevisions.map((revision, index) => (
                    <li key={index}>
                      {revision.title}
                      {revision.revisedAt &&
                        ' · ' + revision.revisedAt.slice(0, 10)}
                      {revision.withdrawn && ' · Withdrawn'}
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </article>
        )
      })}
      {(page > 1 || listing?.hasMore) && (
        <nav aria-label="Findings pages" className={css.pages}>
          {page > 1 && <Link href={pageUrl(page - 1)}>Previous page</Link>}
          <Text as="span" variant="label" aria-current="page">
            Page {page}
          </Text>
          {listing?.hasMore && <Link href={pageUrl(page + 1)}>Next page</Link>}
        </nav>
      )}
      {project && <BridgeContribution kind="project" />}
    </div>
  )
}
