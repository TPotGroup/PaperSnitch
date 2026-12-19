import { reference, type listPapers } from '@papersnitch/contracts'
import { useCallback, useId, useRef, useState } from 'react'
import { Button } from '../../atoms/button/index.tsx'
import { Select } from '../../atoms/select/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import type { Catalogue, LibraryResults } from '../../data.ts'
import { Feedback } from '../../molecules/feedback/index.tsx'
import { TextField } from '../../molecules/text-field/index.tsx'
import css from './library-filters.module.css'

export type Filters = Omit<ReturnType<typeof listPapers.query.parse>, 'limit'>
function focusSearch(input: HTMLInputElement | null) {
  if (input && window.location.hash === '#paper-title') input.focus()
}
export type FilterProps = {
  catalogue: Catalogue
  filters: Filters
  onChange: (next: Filters, replace?: boolean) => void
}

function count(counts: Record<string, number> | undefined, id: string) {
  return counts ? ' (' + String(counts[id] ?? 0) + ')' : ''
}

export function LibraryFilters({
  catalogue: { tags, categories },
  filters,
  onChange,
  onSearch,
  counts,
}: FilterProps & {
  onSearch: () => void
  counts?:
    | Pick<LibraryResults, 'tagCounts' | 'categoryCounts' | 'withoutTagCounts'>
    | undefined
}) {
  const help = useId()
  const timer = useRef<number | undefined>(undefined)
  const query = JSON.stringify(filters)
  const cleanup = useCallback(
    () => () => {
      window.clearTimeout(timer.current)
    },
    [query],
  )
  const { title = '', categoryId = '', year, tagIds = [] } = filters
  const [draft, setDraft] = useState(title)
  const [prior, setPrior] = useState(title)
  if (prior !== title) {
    setPrior(title)
    if (draft.trim() !== title) setDraft(title)
  }
  const [date, setDate] = useState(year ? String(year) : '')
  const [priorYear, setPriorYear] = useState(year)
  if (priorYear !== year) {
    setPriorYear(year)
    setDate(year ? String(year) : '')
  }
  const invalid = date !== '' && !/^[1-9]\d{0,3}$/.test(date)
  const apply = (patch: Filters, replace = false) => {
    window.clearTimeout(timer.current)
    onChange(
      {
        ...filters,
        cursor: undefined,
        title: draft.trim() || undefined,
        year: invalid ? year : Number(date) || undefined,
        ...patch,
      },
      replace,
    )
  }
  const exact = reference.safeParse(draft).success
  function toggle(id: string) {
    const ids = tagIds.includes(id)
      ? tagIds.filter((t) => t !== id)
      : [...tagIds, id]
    apply({ tagIds: ids.length ? ids : undefined })
  }
  return (
    <form
      role="search"
      ref={cleanup}
      className={css.filters}
      onSubmit={(event) => {
        event.preventDefault()
        if (invalid) {
          event.currentTarget
            .querySelector<HTMLInputElement>('[aria-invalid="true"]')
            ?.focus()
          return
        }
        apply({})
        onSearch()
      }}
    >
      <div className={css.search}>
        <TextField
          type="search"
          id="paper-title"
          ref={focusSearch}
          label="Paper title, author, DOI or PMC ID"
          value={draft}
          placeholder="Enter words, an ID or a link"
          onChange={(e) => {
            const value = e.currentTarget.value
            setDraft(value)
            window.clearTimeout(timer.current)
            if (!value) apply({ title: undefined })
            else
              timer.current = window.setTimeout(() => {
                apply({ title: value.trim() || undefined }, true)
              }, 350)
          }}
        />
        <Button type="submit">Search</Button>
      </div>
      <div className={css.options}>
        {exact ? (
          <Text variant="caption">Exact identifier search</Text>
        ) : (
          <label>
            <input
              type="checkbox"
              checked={filters.broaden === 'abstract'}
              onChange={(event) => {
                apply({
                  broaden: event.currentTarget.checked ? 'abstract' : undefined,
                })
              }}
            />
            Also search abstracts
          </label>
        )}
        <Button
          className={css.clear}
          variant="quiet"
          disabled={
            !draft && !date && !categoryId && !tagIds.length && !filters.broaden
          }
          onClick={() => {
            window.clearTimeout(timer.current)
            setDraft('')
            setDate('')
            onChange({})
          }}
        >
          Clear filters
        </Button>
      </div>
      <div className={css.subjects}>
        <Select
          label="Category"
          value={categoryId}
          onChange={(e) => {
            apply({ categoryId: e.currentTarget.value || undefined })
          }}
        >
          <option value="">All subjects</option>
          {categories.map((c) => (
            <option value={c.id} key={c.id}>
              {c.emoji} {c.label}
              {count(counts?.categoryCounts, c.id)}
            </option>
          ))}
        </Select>
        <Select
          label="Add a tag"
          value=""
          onChange={(e) => {
            if (e.currentTarget.value) toggle(e.currentTarget.value)
          }}
        >
          <option value="">
            {tagIds.length ? 'Choose another' : 'All tags'}
          </option>
          {tags
            .filter((tag) => !tagIds.includes(tag.id))
            .map((tag) => (
              <option value={tag.id} key={tag.id}>
                {tag.emoji} {tag.label}
                {count(counts?.tagCounts, tag.id)}
              </option>
            ))}
        </Select>
        <TextField
          label="Year"
          value={date}
          placeholder="Any"
          inputMode="numeric"
          maxLength={4}
          aria-invalid={invalid}
          aria-describedby={help}
          onChange={(e) => {
            const value = e.currentTarget.value
            setDate(value)
            if (!value || /^[1-9]\d{3}$/.test(value))
              apply({ year: Number(value) || undefined })
          }}
        />
      </div>
      <Feedback
        id={help}
        state={invalid ? 'error' : 'hint'}
        messages={{
          hint: 'Papers must have every selected tag. Counts show how many papers each choice would return.',
          error: 'Enter a year from 1 to 9999.',
        }}
      />
      {tagIds.length > 0 && (
        <div className={css.selected}>
          {tagIds.map((id) => {
            const tag = tags.find((item) => item.id === id)
            return (
              <Button
                key={id}
                variant="secondary"
                onClick={() => {
                  toggle(id)
                }}
              >
                <span aria-hidden>{tag?.emoji}</span>
                Remove {tag?.label ?? id}
                {count(counts?.withoutTagCounts, id)}
              </Button>
            )
          })}
        </div>
      )}
    </form>
  )
}
