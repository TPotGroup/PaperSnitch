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
import { AbstractBox } from '../../molecules/abstract-box/index.tsx'
import { AuthorList } from '../../molecules/author-list/index.tsx'
import { BridgeContribution } from '../../molecules/bridge-contribution/index.tsx'
import { Follow } from '../../molecules/follow/index.tsx'
import { LoadState } from '../../molecules/load-state/index.tsx'
import { Pagination } from '../../molecules/pagination/index.tsx'
import { TagChip } from '../../molecules/tag-chip/index.tsx'
import {
  LibraryFilters,
  type FilterProps,
} from '../../organisms/library-filters/index.tsx'
import { Shortlist } from '../../organisms/shortlist/index.tsx'
import { repository } from '../../repository.ts'
import css from './library.module.css'

type Props = Omit<FilterProps, 'catalogue'> & {
  catalogue: Result<Catalogue>
  results: Result<LibraryResults>
  source?: { name: string; url: string; description: string } | undefined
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
  source,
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
  const limited =
    filters.year ||
    filters.yearTo ||
    filters.categoryId ||
    filters.tagIds?.length ||
    filters.needs
  const filtered = filters.title || limited
  const bare =
    !source &&
    !filtered &&
    !filters.cursor &&
    data?.papers.length === 0 &&
    !data.total
  const none = !bare && data?.papers.length === 0
  const widen = limited ? (
    <Button
      variant="secondary"
      onClick={() => {
        onChange(
          filters.title
            ? { title: filters.title, broaden: filters.broaden }
            : {},
        )
      }}
    >
      {filters.title || source ? 'Remove the filters' : 'Show all papers'}
    </Button>
  ) : null
  const follow =
    subject || filters.tagIds?.length ? (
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
    ) : null
  return (
    <div className={css.library}>
      <div className={css.intro}>
        {source && <Link href="/sources">Paper sources</Link>}
        <Text variant="title">{source?.name ?? 'Search papers'}</Text>
        {source ? (
          <>
            <Text>{source.description}</Text>
            <Link href={source.url}>Visit {source.name}</Link>
          </>
        ) : (
          <Link href="/sources">Browse paper sources</Link>
        )}
      </div>
      {!bare && (
        <div className={css.panel}>
          {'data' in catalogue ? (
            <LibraryFilters
              catalogue={catalogue.data}
              filters={filters}
              source={source?.name}
              onChange={onChange}
              onSearch={showResults}
              counts={
                data && { ...data, total: data.total ?? data.papers.length }
              }
            />
          ) : (
            <LoadState
              subject="the search filters"
              onRetry={'retry' in catalogue ? catalogue.retry : undefined}
            />
          )}
        </div>
      )}
      {filters.needs && (
        <Text className={css.outside}>
          These papers have no subject or no tags. Open a paper, then use the
          link in its result to suggest a subject or tags on GitHub.
        </Text>
      )}
      {shortlist && shortlist.entries.length > 0 && (
        <Shortlist {...shortlist} ref={panel} />
      )}
      {!bare && (
        <div className={css.heading} ref={heading} tabIndex={-1}>
          <Text variant="heading">
            {none
              ? ref
                ? 'This paper is not in the library'
                : filters.title
                  ? 'No papers match “' + filters.title + '”'
                  : filtered
                    ? 'No papers match these filters'
                    : source && !filters.cursor
                      ? 'No papers from this source yet'
                      : 'No papers on this page'
              : filtered
                ? 'Search results'
                : source
                  ? 'Papers from this source'
                  : 'All papers'}
          </Text>
          {!none && (
            <Link
              href={
                ref ? '/imports?ref=' + encodeURIComponent(ref) : '/imports'
              }
            >
              {ref ? 'Check for a new version' : 'Import a paper'}
            </Link>
          )}
        </div>
      )}
      {!none && follow}
      {'data' in results ? (
        <>
          {bare ? (
            <div className={css.empty}>
              <Text variant="heading">The library has no papers yet</Text>
              <Text>Add the first one with its DOI or PMC ID.</Text>
              <div className={css.actions}>
                <Link className={css.primary} href="/imports">
                  Import a paper
                </Link>
              </div>
            </div>
          ) : results.data.papers.length === 0 ? (
            <div className={css.empty}>
              {ref ? (
                <>
                  <Text>
                    {limited || source
                      ? 'We looked for this identifier with your filters on.'
                      : 'Import it with the identifier you searched for.'}
                  </Text>
                  <div className={css.actions}>
                    <Link
                      className={css.primary}
                      href={'/imports?ref=' + encodeURIComponent(ref)}
                    >
                      Import this reference
                    </Link>
                    {widen}
                  </div>
                </>
              ) : filtered ? (
                <>
                  {filters.title && source ? (
                    <Link
                      href={
                        '/library?title=' + encodeURIComponent(filters.title)
                      }
                    >
                      Search the full library
                    </Link>
                  ) : (
                    filters.title && (
                      <Text>
                        We searched{' '}
                        {filters.broaden
                          ? 'titles, authors and abstracts'
                          : 'titles and authors'}
                        {limited || source
                          ? ', but only in papers that match your filters'
                          : ''}
                        .
                      </Text>
                    )
                  )}
                  <div className={css.actions}>
                    {filters.title && !filters.broaden && (
                      <Button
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
                    {widen}
                  </div>
                  {filters.title && (
                    <Text className={css.outside}>
                      Not in the library? Find its DOI or PMC ID on{' '}
                      <Link
                        newTab
                        href={
                          'https://pmc.ncbi.nlm.nih.gov/?term=' +
                          encodeURIComponent(filters.title)
                        }
                      >
                        PubMed Central
                      </Link>
                      , then <Link href="/imports">import the paper</Link>.
                    </Text>
                  )}
                </>
              ) : source && !filters.cursor ? (
                <Link href="/library">Search the full library</Link>
              ) : (
                <Text>Go back to the first page to see the papers.</Text>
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
                  <AuthorList
                    authors={paper.authors}
                    authorOrcids={paper.authorOrcids}
                  />
                  {paper.abstractPreview && paper.versionId && (
                    <div className={css.preview}>
                      <AbstractBox abstract={paper.abstractPreview} collapsible>
                        <Link
                          href={
                            '/papers/' +
                            paper.paperId +
                            '?version=' +
                            paper.versionId +
                            '&page=1'
                          }
                        >
                          Read from page 1
                        </Link>
                      </AbstractBox>
                    </div>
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
                    {filters.needs && (
                      <Link
                        href={
                          repository +
                          '/issues/new?' +
                          new URLSearchParams({
                            title: 'Classification for ' + paper.title,
                            body:
                              'PaperSnitch paper: /papers/' +
                              paper.paperId +
                              '\n\nSuggested subject:\n\nSuggested tags:\n\nEvidence from the paper:\n',
                          }).toString()
                        }
                      >
                        Suggest a subject or tags
                      </Link>
                    )}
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
      {source && <BridgeContribution kind="source" />}
    </div>
  )
}
