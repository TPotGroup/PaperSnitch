import type { MouseEvent, ReactNode } from 'react'
import {
  accountUrl,
  filterNames,
  followFilters,
  postFilters,
  publicFilters,
  sectionNames,
  type AccountLocation,
  type AccountSection,
} from '../../../account-navigation.ts'
import { Link } from '../../atoms/link/index.tsx'
import css from './account-sections.module.css'

const sections: AccountSection[] = ['following', 'posts', 'agents', 'public']

export function AccountSections({
  location,
  onNavigate,
}: {
  location: AccountLocation
  onNavigate?: (location: AccountLocation) => void
}) {
  function open(event: MouseEvent<HTMLAnchorElement>, next: AccountLocation) {
    if (
      !onNavigate ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0
    )
      return
    event.preventDefault()
    onNavigate(next)
  }

  const { section, filter } = location
  const filters =
    section === 'following'
      ? followFilters
      : section === 'posts'
        ? postFilters
        : section === 'public'
          ? publicFilters
          : []
  return (
    <div className={css.controls}>
      <nav aria-label="Account sections" className={css.sections}>
        {sections.map((item) => {
          const next = { section: item, filter: 'all', page: 1 } as const
          return (
            <Link
              key={item}
              href={accountUrl(next)}
              aria-current={section === item ? 'page' : undefined}
              onClick={(event) => {
                open(event, next)
              }}
            >
              {sectionNames[item]}
            </Link>
          )
        })}
      </nav>
      {filters.length > 0 && (
        <nav
          aria-label={sectionNames[section] + ' filters'}
          className={css.filters}
        >
          {filters.map((item) => {
            const next = { section, filter: item, page: 1 }
            return (
              <Link
                key={item}
                href={accountUrl(next)}
                aria-current={filter === item ? 'page' : undefined}
                onClick={(event) => {
                  open(event, next)
                }}
              >
                {filterNames[item]}
              </Link>
            )
          })}
        </nav>
      )}
    </div>
  )
}

export function AccountReturn({ origin }: { origin: AccountLocation }) {
  return (
    <nav aria-label="Return to account" className={css.back}>
      <Link href={accountUrl(origin)}>
        Back to {sectionNames[origin.section]}
      </Link>
    </nav>
  )
}

export function AccountLinks({ children }: { children: ReactNode }) {
  return <div className={css.filters}>{children}</div>
}
