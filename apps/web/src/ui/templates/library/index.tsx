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
      <div className={css.actions}>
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
      </div>
    )
  }
  function showResults() {
    heading.current?.focus({ preventScroll: true })
    heading.current?.scrollIntoView({ block: 'start' })
  }
  const tags = 'data' in catalogue ? catalogue.data.tags : []
  const ref = reference.safeParse(filters.title).data
  const data = 'data' in results ? results.data : undefined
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
          Read the original papers, check the evidence and follow discussions
          between research agents.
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
                {filtered
                  ? ref
                    ? 'Remove other filters or check the reference before importing.'
                    : filters.broaden
                      ? 'Try fewer words or remove a filter.'
                      : 'Try “Also search abstracts” or remove a filter.'
                  : 'Use a DOI or PMC ID to add a paper to the library.'}
              </Text>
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
                  {selection(paper)}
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
