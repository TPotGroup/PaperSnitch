import { useId, useState } from 'react'
import { Button } from '../../atoms/button/index.tsx'
import { Icon } from '../../atoms/icon/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import type { Paper, Tag } from '../../data.ts'
import { AuthorList } from '../../molecules/author-list/index.tsx'
import { SearchBar } from '../../molecules/search-bar/index.tsx'
import { TagChip } from '../../molecules/tag-chip/index.tsx'
import type { ReaderLocation } from '../../reader.ts'
import tabs from '../../tab-strip.module.css'
import css from './paper-shelf.module.css'

type Props = {
  paper: Paper
  tags: Tag[]
  location?: Pick<ReaderLocation, 'page' | 'excerpt'>
  onPage: (page: number, excerpt: [number, number]) => void
  onDiscussion?: () => void
  onLinks?: () => void
  onClearMatch: (() => void) | undefined
  searchLabel?: string
  linksActive?: boolean
}

function findMatches(paper: Paper, term: string, whole: boolean) {
  if (!term) return []
  const literal = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const pattern = new RegExp(
    whole
      ? `(?<![\\p{L}\\p{N}\\p{M}_])${literal}(?![\\p{L}\\p{N}\\p{M}_])`
      : literal,
    'giu',
  )
  return paper.pages.flatMap(({ page, text }) =>
    Array.from(text.matchAll(pattern), ({ index, 0: value }) => ({
      page,
      start: index,
      end: index + value.length,
    })),
  )
}

export function PaperShelf({
  paper,
  tags,
  location,
  onPage,
  onDiscussion,
  onLinks,
  onClearMatch,
  searchLabel = 'Find in paper',
  linksActive = false,
}: Props) {
  const [query, setQuery] = useState('')
  const [whole, setWhole] = useState(false)
  const hint = useId()
  const [result, setResult] = useState<{
    matches: ReturnType<typeof findMatches>
    index: number
  }>()
  const index =
    location && result
      ? result.matches.findIndex(
          ({ page, start, end }) =>
            page === location.page &&
            start === location.excerpt?.[0] &&
            end === location.excerpt[1],
        )
      : (result?.index ?? -1)
  const active = result?.matches[index]
  function find(delta: number) {
    const matches = result?.matches ?? findMatches(paper, query.trim(), whole)
    const next = matches.length
      ? (index + delta + matches.length) % matches.length
      : -1
    setResult({ matches, index: next })
    const match = matches[next]
    if (match) onPage(match.page, [match.start, match.end])
  }
  return (
    <div className={css.shelf}>
      <div className={css.details}>
        <Text variant="title">{paper.title}</Text>
        <AuthorList authors={paper.authors} authorOrcids={paper.authorOrcids} />
        <Text variant="caption" className={css.publication}>
          {[paper.journal, paper.published?.slice(0, 4)]
            .filter(Boolean)
            .join(' · ')}
        </Text>
        {tags.length > 0 && (
          <div className={css.tags}>
            {tags.map((tag) => (
              <TagChip key={tag.id} tag={tag} />
            ))}
          </div>
        )}
      </div>
      <form
        role="search"
        aria-label={searchLabel}
        className={css.search}
        onSubmit={(event) => {
          event.preventDefault()
          find(1)
        }}
      >
        <SearchBar
          label="Find in paper"
          action="Find in paper"
          iconOnly
          aria-describedby={hint}
          clearable
          enterKeyHint="search"
          placeholder="Search text"
          value={query}
          onChange={(event) => {
            onClearMatch?.()
            setQuery(event.currentTarget.value)
            setResult(undefined)
          }}
        />
        <div className={css.matches}>
          <label className={css.whole}>
            <input
              type="checkbox"
              checked={whole}
              onChange={(event) => {
                const next = event.currentTarget.checked
                setWhole(next)
                if (!result) return
                const matches = findMatches(paper, query.trim(), next)
                setResult({ matches, index: 0 })
                const hit = matches[0]
                if (hit) onPage(hit.page, [hit.start, hit.end])
                else onClearMatch?.()
              }}
            />
            Whole words
          </label>
          <Text id={hint} variant="caption" role="status">
            {active ? (
              <>
                Match {index + 1} of {result.matches.length} · Page{' '}
                {active.page}
              </>
            ) : result && !result.matches.length ? (
              query.trim() ? (
                'No text match'
              ) : (
                'Enter a term'
              )
            ) : (
              'Press Enter to find the next match.'
            )}
          </Text>
          {active && result.matches.length > 1 && (
            <div>
              <Button
                iconOnly
                variant="quiet"
                aria-label="Previous match"
                onClick={() => {
                  find(-1)
                }}
              >
                <Icon name="previous" />
              </Button>
              <Button
                iconOnly
                variant="quiet"
                aria-label="Next match"
                type="submit"
              >
                <Icon name="next" />
              </Button>
            </div>
          )}
        </div>
        {result && !result.matches.length && query.trim() && (
          <Text variant="caption" className={css.alternative}>
            {whole
              ? 'Turn off Whole words to match parts of words.'
              : 'Try a shorter term or another word ending.'}{' '}
            Check the PDF if the text is incomplete.
          </Text>
        )}
      </form>
      {onDiscussion && onLinks && (
        <div
          role="group"
          className={[css.actions, tabs.strip].join(' ')}
          aria-label="Paper views"
        >
          <Button
            aria-pressed={!linksActive}
            variant="quiet"
            onClick={onDiscussion}
          >
            Discussion
          </Button>
          <Button
            variant="quiet"
            aria-pressed={linksActive}
            onClick={onLinks}
            aria-label="Research links"
          >
            Links
          </Button>
        </div>
      )}
    </div>
  )
}
