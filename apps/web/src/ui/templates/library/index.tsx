import { useRef } from 'react'
import { Link } from '../../atoms/link/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import type { Catalogue, LibraryResults, Result } from '../../data.ts'
import { AuthorList } from '../../molecules/author-list/index.tsx'
import { LoadState } from '../../molecules/load-state/index.tsx'
import { Pagination } from '../../molecules/pagination/index.tsx'
import { TagChip } from '../../molecules/tag-chip/index.tsx'
import {
  LibraryFilters,
  type FilterProps,
} from '../../organisms/library-filters/index.tsx'
import css from './library.module.css'

type Props = Omit<FilterProps, 'catalogue'> & {
  catalogue: Result<Catalogue>
  results: Result<LibraryResults>
}
export function Library({ catalogue, results, filters, onChange }: Props) {
  const heading = useRef<HTMLDivElement>(null)
  function showResults() {
    heading.current?.focus({ preventScroll: true })
    heading.current?.scrollIntoView({ block: 'start' })
  }
  const tags = 'data' in catalogue ? catalogue.data.tags : []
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
          />
        ) : (
          <LoadState
            subject="the search filters"
            onRetry={'retry' in catalogue ? catalogue.retry : undefined}
          />
        )}
      </div>
      <div className={css.heading} ref={heading} tabIndex={-1}>
        <Text variant="heading">
          {filtered ? 'Search results' : 'All papers'}
        </Text>
        <Link href="/imports">Submit a paper</Link>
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
                  ? 'Try a shorter title or remove a filter.'
                  : 'Check the public queue for papers in progress.'}
              </Text>
              {!filtered && <Link href="/imports">View the import queue</Link>}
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
                  {paper.tagIds.length > 0 && (
                    <div className={css.tags}>
                      {tags
                        .filter((t) => paper.tagIds.includes(t.id))
                        .map((tag) => (
                          <TagChip key={tag.id} tag={tag} />
                        ))}
                    </div>
                  )}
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
