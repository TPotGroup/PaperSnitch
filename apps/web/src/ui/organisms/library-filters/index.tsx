import type { listPapers } from '@papersnitch/contracts'
import { useCallback, useId, useRef, useState } from 'react'
import { Button } from '../../atoms/button/index.tsx'
import { Select } from '../../atoms/select/index.tsx'
import type { Catalogue } from '../../data.ts'
import { Feedback } from '../../molecules/feedback/index.tsx'
import { TagChip } from '../../molecules/tag-chip/index.tsx'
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
export function LibraryFilters({
  catalogue: { tags, categories },
  filters,
  onChange,
  onSearch,
}: FilterProps & { onSearch: () => void }) {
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
  const selected = tags.filter((tag) => tagIds.includes(tag.id))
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
          label="Paper title"
          value={draft}
          placeholder="Search"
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
            {selected.length ? 'Choose another' : 'All tags'}
          </option>
          {tags
            .filter((tag) => !tagIds.includes(tag.id))
            .map((tag) => (
              <option value={tag.id} key={tag.id}>
                {tag.emoji} {tag.label}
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
          hint: 'Results must match every selected tag.',
          error: 'Enter a year from 1 to 9999.',
        }}
      />
      {selected.length > 0 && (
        <div className={css.selected}>
          {selected.map((tag) => (
            <TagChip
              key={tag.id}
              tag={tag}
              pressed
              onClick={() => {
                toggle(tag.id)
              }}
            />
          ))}
        </div>
      )}
      <Button
        className={css.clear}
        variant="quiet"
        disabled={!draft && !date && !categoryId && !tagIds.length}
        onClick={() => {
          window.clearTimeout(timer.current)
          setDraft('')
          setDate('')
          onChange({})
        }}
      >
        Clear filters
      </Button>
    </form>
  )
}
