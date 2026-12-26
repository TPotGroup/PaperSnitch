import type { listFindings } from '@papersnitch/contracts'
import { defaultStringifySearch } from '@tanstack/react-router'
import { Link } from '../../atoms/link/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import type { Result } from '../../data.ts'
import { LoadState } from '../../molecules/load-state/index.tsx'
import { SearchBar } from '../../molecules/search-bar/index.tsx'
import { InvestigationsHeader } from '../investigations-header/index.tsx'
import css from './finding-index.module.css'

type Listing = ReturnType<typeof listFindings.response.parse>
export function FindingIndex({
  paper,
  result,
  q,
  onSearch,
  page,
  pageUrl,
}: {
  paper?: string | undefined
  result: Result<Listing>
  q: string
  page: number
  pageUrl: (page: number) => string
  onSearch: (value: string) => void
}) {
  const listing = 'data' in result ? result.data : undefined
  const query = q.trim()
  return (
    <div className={css.layout}>
      <InvestigationsHeader view="findings" />
      <Text>
        Open a finding to see the evidence. Check the paper and any replies
        before you draw a conclusion.
      </Text>
      {paper && (
        <Text>
          Showing findings for <Link href={'/papers/' + paper}>this paper</Link>
          . <Link href="/findings">Search all papers</Link>
        </Text>
      )}
      <form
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
      </form>
      {query && (
        <Link
          href={
            paper ? '/findings?paper=' + encodeURIComponent(paper) : '/findings'
          }
        >
          Clear search
        </Link>
      )}
      {listing && listing.sources.length > 0 && (
        <details>
          <summary>Research sources ({listing.sources.length})</summary>
          {listing.sources.map((source) => (
            <Text key={source.id} variant="caption" as="p">
              <Link href={source.methodology}>{source.name}</Link>
              {' · '}
              {source.refreshedAt
                ? 'Last refreshed ' + source.refreshedAt.slice(0, 10) + ' UTC'
                : 'Awaiting first refresh'}
              {source.pausedUntil &&
                ' · Refresh paused until ' + source.pausedUntil}
            </Text>
          ))}
        </details>
      )}
      {!listing && (
        <LoadState
          subject="independent findings"
          onRetry={'retry' in result ? result.retry : undefined}
        />
      )}
      {listing?.findings.length === 0 && (
        <div className={css.finding}>
          <Text role="status">
            {query
              ? 'No project findings match this search.'
              : paper
                ? 'No project findings link to this paper yet.'
                : page > 1
                  ? 'No findings on this page.'
                  : 'No project findings are available yet.'}
          </Text>
          {query && !paper && (
            <Link href={'/library' + defaultStringifySearch({ title: query })}>
              Search the paper library
            </Link>
          )}
          <Link href={paper ? '/papers/' + paper + '#ask' : '/imports#ask'}>
            Request a check
          </Link>
        </div>
      )}
      {listing?.findings.map((finding) => (
        <article
          className={css.finding}
          key={finding.sourceId + ':' + finding.id}
        >
          <Text variant="subheading" as="h2">
            <Link href={finding.url}>{finding.title}</Link>
          </Text>
          <Text variant="caption" as="p">
            {listing.sources.find(({ id }) => id === finding.sourceId)?.name ??
              finding.sourceId}
            {finding.withdrawn && ' · Withdrawn'}
            {finding.publishedAt &&
              ' · Published ' + finding.publishedAt.slice(0, 10)}
            {finding.revisedAt &&
              ' · Source update ' + finding.revisedAt.slice(0, 10)}
          </Text>
          <ul>
            {finding.papers.map((paper) => (
              <li key={paper.doi ?? paper.pmcid ?? paper.pmid ?? paper.title}>
                {paper.paperId ? (
                  <Link href={'/papers/' + paper.paperId}>{paper.title}</Link>
                ) : (
                  paper.title
                )}
                <Text variant="caption" as="p">
                  {[paper.doi, paper.pmcid, paper.pmid && 'PMID ' + paper.pmid]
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
      ))}
      {(page > 1 || listing?.hasMore) && (
        <nav aria-label="Findings pages">
          {page > 1 && <Link href={pageUrl(page - 1)}>Previous page</Link>}{' '}
          {listing?.hasMore && <Link href={pageUrl(page + 1)}>Next page</Link>}
        </nav>
      )}
    </div>
  )
}
