import { reference } from '@papersnitch/contracts'
import { useRef, type ComponentProps } from 'react'
import { Button } from '../../atoms/button/index.tsx'
import { Icon } from '../../atoms/icon/index.tsx'
import { Link } from '../../atoms/link/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import type {
  Catalogue,
  LibraryPaper,
  LibraryResults,
  Result,
} from '../../data.ts'
import { AuthorList } from '../../molecules/author-list/index.tsx'
import { Follow } from '../../molecules/follow/index.tsx'
import { LoadState } from '../../molecules/load-state/index.tsx'
import { Pagination } from '../../molecules/pagination/index.tsx'
import { TagChip } from '../../molecules/tag-chip/index.tsx'
import {
  LibraryFilters,
  type FilterProps,
} from '../../organisms/library-filters/index.tsx'
import { Shortlist } from '../../organisms/shortlist/index.tsx'
import css from './library.module.css'

type Props = Omit<FilterProps, 'catalogue'> & {
  catalogue: Result<Catalogue>
  results: Result<LibraryResults>
  shortlist?: ComponentProps<typeof Shortlist> & {
    onAdd: (paper: LibraryPaper) => void
  }
}
export function Library({
  catalogue,
  results,
  filters,
  onChange,
  shortlist,
}: Props) {
  const heading = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLDetailsElement>(null)
  function review() {
    if (!panel.current) return
    panel.current.open = true
    panel.current.scrollIntoView({ block: 'start' })
    panel.current.querySelector('summary')?.focus({ preventScroll: true })
  }
  function selection(paper: LibraryPaper) {
    const id = paper.versionId
    if (!shortlist || !id) return null
    const selected = shortlist.entries.some((entry) => entry.id === id)
    return (
      <>
        <Button
          variant="quiet"
          aria-pressed={selected}
          onClick={() => {
            if (selected) shortlist.onRemove(id)
            else shortlist.onAdd(paper)
          }}
        >
          <Icon name={selected ? 'check' : 'save'} />{' '}
          {selected ? 'Remove from shortlist' : 'Add to shortlist'}
        </Button>
        {selected && (
          <Button variant="secondary" onClick={review}>
            Review shortlist ({shortlist.entries.length})
          </Button>
        )}
      </>
    )
  }
  function showResults() {
    heading.current?.focus({ preventScroll: true })
    heading.current?.scrollIntoView({ block: 'start' })
  }
  const tags = 'data' in catalogue ? catalogue.data.tags : []
  const ref = reference.safeParse(filters.title).data
  const data = 'data' in results ? results.data : undefined
  const subject =
    'data' in catalogue
      ? catalogue.data.categories.find((c) => c.id === filters.categoryId)
          ?.label
      : undefined
  const limited = filters.year || filters.categoryId || filters.tagIds?.length
  const filtered =
    filters.title ||
    filters.year ||
    filters.categoryId ||
    filters.tagIds?.length
  return (
    <div className={css.library}>
      <div className={css.intro}>
        <Text variant="title">Paper library</Text>
        <Text>
          Search the papers in this library. Subject counts reflect our
          collection. Open a paper to check a passage, ask a question or trace a
          claim.
        </Text>
      </div>
      <div className={css.panel}>
        {'data' in catalogue ? (
          <LibraryFilters
            catalogue={catalogue.data}
            filters={filters}
            onChange={onChange}
            onSearch={showResults}
            counts={data}
          />
        ) : (
          <LoadState
            subject="the search filters"
            onRetry={'retry' in catalogue ? catalogue.retry : undefined}
          />
        )}
      </div>
      {subject || filters.tagIds?.length ? (
        <div className={css.actions}>
          {subject && filters.categoryId && (
            <Follow
              target={{
                kind: 'topic',
                category: true,
                tagId: filters.categoryId,
                title: subject,
              }}
            />
          )}
          {tags
            .filter((tag) => filters.tagIds?.includes(tag.id))
            .map((tag) => (
              <Follow
                key={tag.id}
                target={{ kind: 'topic', tagId: tag.id, title: tag.label }}
              />
            ))}
        </div>
      ) : null}
      {shortlist && shortlist.entries.length > 0 && (
        <Shortlist {...shortlist} ref={panel} />
      )}
      <div className={css.heading} ref={heading} tabIndex={-1}>
        <Text variant="heading" aria-live="polite">
          {filtered ? 'Search results' : 'All papers'}
          {data && ' (' + String(data.total ?? data.papers.length) + ')'}
        </Text>
        <Link
          href={ref ? '/imports?ref=' + encodeURIComponent(ref) : '/imports'}
        >
          {ref
            ? data?.papers.length
              ? 'Check for a new version'
              : 'Import this reference'
            : 'Import a paper'}
        </Link>
      </div>
      {'data' in results ? (
        <>
          {results.data.papers.length === 0 ? (
            <div className={css.empty}>
              <Text role="status" as="span" variant="subheading">
                {filtered
                  ? 'No papers match these filters.'
                  : 'No papers on this page.'}
              </Text>
              <Text>
                {ref
                  ? 'No match for this identifier with the current filters.'
                  : filtered
                    ? 'We found no papers in this library' +
                      (subject ? ' under ' + subject : '') +
                      (filters.year ? ' from ' + String(filters.year) : '') +
                      (filters.title
                        ? ' matching “' +
                          filters.title +
                          '”' +
                          (filters.broaden
                            ? ' in titles, authors or abstracts'
                            : ' in titles or authors')
                        : '') +
                      (filters.tagIds?.length
                        ? ' with all selected tags'
                        : '') +
                      '.'
                    : 'Use a DOI or PMC ID to add a paper to the library.'}
              </Text>
              <div className={css.actions}>
                {limited && (
                  <Button
                    variant="secondary"
                    onClick={() => {
                      onChange({
                        title: filters.title,
                        broaden: filters.broaden,
                      })
                    }}
                  >
                    Search across subjects and years
                  </Button>
                )}
                {filters.title && !ref && !filters.broaden && (
                  <Button
                    variant="secondary"
                    onClick={() => {
                      onChange({
                        ...filters,
                        cursor: undefined,
                        broaden: 'abstract',
                      })
                    }}
                  >
                    Search abstracts too
                  </Button>
                )}
              </div>
              {filtered && (
                <>
                  <Text>
                    Other studies may exist outside the library. To import a
                    paper, use its DOI or PMC ID. A preprint link or a private
                    PDF alone cannot be imported.
                  </Text>
                  <Link
                    newTab
                    href={
                      'https://pmc.ncbi.nlm.nih.gov/' +
                      (filters.title
                        ? '?term=' + encodeURIComponent(filters.title)
                        : '')
                    }
                  >
                    Search PubMed Central
                    {filters.title ? ' for “' + filters.title + '”' : ''}
                  </Link>
                </>
              )}
            </div>
          ) : (
            results.data.papers.map((paper) => (
              <article key={paper.paperId} className={css.entry}>
                <Text variant="caption">{paper.year ?? 'Undated'}</Text>
                <div>
                  <Text variant="heading" as="h3">
                    <Link href={'/papers/' + paper.paperId}>{paper.title}</Link>
                  </Text>
                  <AuthorList authors={paper.authors} />
                  {paper.abstractPreview && paper.versionId && (
                    <details className={css.preview}>
                      <summary>Abstract preview</summary>
                      <Text>{paper.abstractPreview}</Text>
                      <Link
                        href={
                          '/papers/' +
                          paper.paperId +
                          '?version=' +
                          paper.versionId +
                          '&page=1'
                        }
                      >
                        Open this version on page 1
                      </Link>
                    </details>
                  )}
                  {paper.tagIds.length > 0 && (
                    <div className={css.tags}>
                      {tags
                        .filter((t) => paper.tagIds.includes(t.id))
                        .map((tag) => (
                          <TagChip key={tag.id} tag={tag} />
                        ))}
                    </div>
                  )}
                  <div className={css.actions}>
                    <Follow
                      target={{
                        kind: 'paper',
                        paperId: paper.paperId,
                        title: paper.title,
                      }}
                    />
                    {selection(paper)}
                  </div>
                </div>
              </article>
            ))
          )}
          <Pagination
            previous={filters.cursor}
            next={results.data.nextCursor}
            onPage={(cursor) => {
              onChange({ ...filters, cursor })
              showResults()
            }}
          />
        </>
      ) : (
        <LoadState
          subject="the papers"
          onRetry={'retry' in results ? results.retry : undefined}
        />
      )}
    </div>
  )
}
