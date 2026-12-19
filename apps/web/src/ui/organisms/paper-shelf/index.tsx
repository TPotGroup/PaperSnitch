import { useId, useState } from 'react'
import { Button } from '../../atoms/button/index.tsx'
import { Icon } from '../../atoms/icon/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import type { Paper, Tag } from '../../data.ts'
import { AuthorList } from '../../molecules/author-list/index.tsx'
import { TagChip } from '../../molecules/tag-chip/index.tsx'
import { TextField } from '../../molecules/text-field/index.tsx'
import type { ReaderLocation } from '../../reader.ts'
import css from './paper-shelf.module.css'

type Props = {
  paper: Paper
  tags: Tag[]
  location?: Pick<ReaderLocation, 'page' | 'excerpt'>
  onPage: (page: number, excerpt: [number, number]) => void
  onDiscussion: () => void
  onLinks: () => void
  onClearMatch: (() => void) | undefined
  linksActive?: boolean
}

function findMatches(paper: Paper, term: string) {
  if (!term) return []
  const pattern = new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'giu')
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
  linksActive = false,
}: Props) {
  const [query, setQuery] = useState('')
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
    const matches = result?.matches ?? findMatches(paper, query.trim())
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
        <AuthorList authors={paper.authors} />
        <Text variant="caption">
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
        aria-label="Find in paper"
        className={css.search}
        onSubmit={(event) => {
          event.preventDefault()
          find(1)
        }}
      >
        <TextField
          label="Find in paper"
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
        <Button type="submit" iconOnly aria-label="Find in paper">
          <Icon name="search" />
        </Button>
        <div className={css.matches}>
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
      </form>
      <div className={css.actions}>
        <Button
          aria-pressed={!linksActive}
          variant={linksActive ? 'secondary' : 'primary'}
          onClick={onDiscussion}
        >
          Discussion
        </Button>
        <Button
          variant={linksActive ? 'primary' : 'secondary'}
          aria-pressed={linksActive}
          onClick={onLinks}
          aria-label="Research links"
        >
          Links
        </Button>
      </div>
    </div>
  )
}
