import { reference, type listPapers } from '@papersnitch/contracts'
import { useCallback, useId, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Button } from '../../atoms/button/index.tsx'
import { Icon } from '../../atoms/icon/index.tsx'
import { Select } from '../../atoms/select/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import type { Catalogue, LibraryResults } from '../../data.ts'
import { Feedback } from '../../molecules/feedback/index.tsx'
import { SearchBar } from '../../molecules/search-bar/index.tsx'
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

const fullYear = /^[1-9]\d{3}$/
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
    Pick<LibraryResults, 'total' | 'tagCounts' | 'categoryCounts'> | undefined
}) {
  const help = useId()
  const panel = useId()
  const toggle = useRef<HTMLButtonElement>(null)
  const yearField = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [left, setLeft] = useState(false)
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
  const invalid = date !== '' && !fullYear.test(date)
  const showError =
    invalid && (left || date.length === 4 || !/^[1-9]\d*$/.test(date))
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
  const subject = categories.find((item) => item.id === categoryId)
  const active: {
    key: string
    emoji?: string | undefined
    label: string
    without: Filters
  }[] = tagIds.map((id) => {
    const tag = tags.find((item) => item.id === id)
    const rest = tagIds.filter((item) => item !== id)
    return {
      key: 'tag-' + id,
      emoji: tag?.emoji,
      label: tag?.label ?? id,
      without: { tagIds: rest.length ? rest : undefined },
    }
  })
  if (categoryId)
    active.unshift({
      key: 'subject',
      emoji: subject?.emoji,
      label: subject?.label ?? categoryId,
      without: { categoryId: undefined },
    })
  if (year)
    active.push({
      key: 'year',
      label: String(year),
      without: { year: undefined },
    })
  if (filters.broaden && !exact)
    active.push({
      key: 'abstracts',
      label: 'Abstracts included',
      without: { broaden: undefined },
    })
  return (
    <form
      role="search"
      ref={cleanup}
      className={css.filters}
      onSubmit={(event) => {
        event.preventDefault()
        if (invalid) {
          flushSync(() => {
            setOpen(true)
            setLeft(true)
          })
          yearField.current?.focus()
          return
        }
        apply({})
        onSearch()
      }}
    >
      <SearchBar
        action="Search"
        type="search"
        id="paper-title"
        ref={focusSearch}
        label="Title, author, DOI, PMC ID or link"
        value={draft}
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
      <div className={css.bar}>
        <Button
          ref={toggle}
          className={css.toggle}
          variant="secondary"
          aria-expanded={open}
          aria-controls={panel}
          onClick={() => {
            setOpen(!open)
          }}
        >
          <Icon name="filter" size="small" /> Filters
          {active.length > 0 && ' (' + String(active.length) + ')'}
        </Button>
        <Text role="status" variant="caption">
          {counts?.total !== undefined &&
            counts.total.toLocaleString('en-GB') +
              (counts.total === 1 ? ' paper' : ' papers')}
        </Text>
        <Button
          className={css.clear}
          variant="quiet"
          disabled={!draft && !date && !active.length}
          onClick={() => {
            window.clearTimeout(timer.current)
            setDraft('')
            setDate('')
            setLeft(false)
            onChange({})
            toggle.current?.focus()
          }}
        >
          Clear filters
        </Button>
      </div>
      {active.length > 0 && (
        <div className={css.selected}>
          {active.map(({ key, emoji, label, without }) => (
            <Button
              key={key}
              className={css.chip}
              variant="secondary"
              aria-label={'Remove ' + label}
              onClick={() => {
                apply(without)
                toggle.current?.focus()
              }}
            >
              {emoji && <span aria-hidden>{emoji}</span>}
              {label}
              <Icon name="clear" size="small" />
            </Button>
          ))}
        </div>
      )}
      <div id={panel} className={css.more} hidden={!open}>
        <div className={css.subjects}>
          <Select
            label="Subject"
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
              const id = e.currentTarget.value
              if (id) apply({ tagIds: [...tagIds, id] })
            }}
          >
            <option value="">
              {tagIds.length ? 'Add another tag' : 'Any tag'}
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
            ref={yearField}
            label="Year"
            value={date}
            placeholder="Any"
            inputMode="numeric"
            maxLength={4}
            aria-invalid={showError}
            aria-describedby={showError ? help : undefined}
            onBlur={() => {
              setLeft(true)
            }}
            onChange={(e) => {
              const value = e.currentTarget.value
              setDate(value)
              setLeft(false)
              if (!value || fullYear.test(value))
                apply({ year: Number(value) || undefined })
            }}
          />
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
                    broaden: event.currentTarget.checked
                      ? 'abstract'
                      : undefined,
                  })
                }}
              />
              Also search abstracts
            </label>
          )}
          {showError && (
            <Feedback
              id={help}
              state="error"
              messages={{ error: 'Year needs 4 digits' }}
            />
          )}
        </div>
        {tagIds.length > 0 && (
          <Text variant="caption">
            Only papers with every tag you add are shown.
          </Text>
        )}
      </div>
    </form>
  )
}
