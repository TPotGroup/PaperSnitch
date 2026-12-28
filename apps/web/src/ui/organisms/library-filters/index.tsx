import { reference, type listPapers } from '@papersnitch/contracts'
import { useCallback, useId, useRef, useState } from 'react'
import { Button } from '../../atoms/button/index.tsx'
import { Icon } from '../../atoms/icon/index.tsx'
import { Select } from '../../atoms/select/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import type { Catalogue, LibraryResults } from '../../data.ts'
import { SearchBar } from '../../molecules/search-bar/index.tsx'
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
  source,
}: FilterProps & {
  source?: string | undefined
  onSearch: () => void
  counts?:
    | Pick<LibraryResults, 'total' | 'tagCounts' | 'categoryCounts' | 'years'>
    | undefined
}) {
  const panel = useId()
  const toggle = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  const query = JSON.stringify(filters)
  const cleanup = useCallback(
    () => () => {
      window.clearTimeout(timer.current)
    },
    [query],
  )
  const { title = '', categoryId = '', year, yearTo, tagIds = [] } = filters
  const offeredYears = counts?.years
  const [availableYears, setAvailableYears] = useState(offeredYears ?? [])
  if (offeredYears && offeredYears !== availableYears)
    setAvailableYears(offeredYears)
  const years = [...new Set([...availableYears, year, yearTo])]
    .filter((value) => value !== undefined)
    .sort((a, b) => b - a)
  const [draft, setDraft] = useState(title)
  const [prior, setPrior] = useState(title)
  if (prior !== title) {
    setPrior(title)
    if (draft.trim() !== title) setDraft(title)
  }
  const apply = (patch: Filters, replace = false) => {
    window.clearTimeout(timer.current)
    onChange(
      {
        ...filters,
        cursor: undefined,
        title: draft.trim() || undefined,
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
  if (year || yearTo)
    active.push({
      key: 'year',
      label:
        year && yearTo
          ? String(year) + '–' + String(yearTo)
          : yearTo
            ? 'Through ' + String(yearTo)
            : String(year),
      without: { year: undefined, yearTo: undefined },
    })
  if (filters.broaden && !exact)
    active.push({
      key: 'abstracts',
      label: 'Abstracts included',
      without: { broaden: undefined },
    })
  if (filters.needs)
    active.push({
      key: 'classification',
      label: 'Needs classification',
      without: { needs: undefined },
    })
  return (
    <form
      role="search"
      ref={cleanup}
      className={css.filters}
      onSubmit={(event) => {
        event.preventDefault()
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
          disabled={!draft && !active.length}
          onClick={() => {
            window.clearTimeout(timer.current)
            setDraft('')
            onChange({})
            toggle.current?.focus()
          }}
        >
          Clear filters
        </Button>
      </div>
      {(source || active.length > 0) && (
        <div className={css.selected}>
          {source && (
            <Text variant="label" className={css.scope}>
              Source: {source}
            </Text>
          )}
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
          <Select
            label="From year"
            value={year ?? ''}
            disabled={!years.length}
            onChange={(e) => {
              const first = Number(e.currentTarget.value) || undefined
              apply({
                year: first,
                yearTo: first && yearTo && yearTo > first ? yearTo : undefined,
              })
            }}
          >
            <option value="">Any year</option>
            {years.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </Select>
          <Select
            label="Through year"
            value={yearTo ?? ''}
            disabled={!year}
            onChange={(e) => {
              apply({ yearTo: Number(e.currentTarget.value) || undefined })
            }}
          >
            <option value="">Single year</option>
            {years
              .filter((value) => value > (year ?? Infinity))
              .map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
          </Select>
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
