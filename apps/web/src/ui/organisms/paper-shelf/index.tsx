import { useState } from 'react'
import { Button } from '../../atoms/button/index.tsx'
import { Icon } from '../../atoms/icon/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import type { Paper, Tag } from '../../data.ts'
import { AuthorList } from '../../molecules/author-list/index.tsx'
import { TagChip } from '../../molecules/tag-chip/index.tsx'
import { TextField } from '../../molecules/text-field/index.tsx'
import css from './paper-shelf.module.css'

type Props = {
  paper: Paper
  tags: Tag[]
  onPage: (page: number, excerpt: [number, number]) => void
  onDiscussion: () => void
  onLinks: () => void
  onClearMatch: (() => void) | undefined
  linksActive?: boolean
}

export function PaperShelf({
  paper,
  tags,
  onPage,
  onDiscussion,
  onLinks,
  onClearMatch,
  linksActive = false,
}: Props) {
  const [query, setQuery] = useState('')
  const [result, setResult] = useState<{ message: string; match: boolean }>()
  const [index, setIndex] = useState(0)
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
        className={css.search}
        onSubmit={(event) => {
          event.preventDefault()
          const term = query.trim()
          if (!term) {
            setResult({ message: 'Enter a term', match: false })
            return
          }
          const pattern = new RegExp(
            term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
            'iu',
          )
          const matches = paper.pages.flatMap(({ page, text }) => {
            const start = text.search(pattern)
            return start === -1 ? [] : [{ page, start }]
          })
          const match = matches[index]
          if (!match) {
            setResult({ message: 'No text match', match: false })
            return
          }
          setResult({
            match: true,
            message: `Page ${String(match.page)} · ${String(index + 1)} of ${String(matches.length)}`,
          })
          setIndex((index + 1) % matches.length)
          onPage(match.page, [match.start, match.start + term.length])
        }}
      >
        <TextField
          label="Find in paper"
          clearable
          enterKeyHint="search"
          placeholder="Search text"
          value={query}
          onChange={(event) => {
            onClearMatch?.()
            setQuery(event.currentTarget.value)
            setResult(undefined)
            setIndex(0)
          }}
        />
        <Button type="submit" iconOnly aria-label="Find in paper">
          <Icon name="search" />
        </Button>
        <Text variant="caption" role="status">
          {onClearMatch || !result?.match ? result?.message : ''}
        </Text>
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
