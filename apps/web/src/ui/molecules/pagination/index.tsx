import { Button } from '../../atoms/button/index.tsx'
import { Icon } from '../../atoms/icon/index.tsx'
import css from './pagination.module.css'

export type PaginationProps = {
  previous?: string | undefined
  next?: string | undefined
  onPage: (cursor: string | undefined) => void
}
export function Pagination({ previous, next, onPage }: PaginationProps) {
  if (!previous && !next) return null
  return (
    <nav aria-label="Pagination" className={css.pages}>
      {previous && (
        <Button
          variant="quiet"
          onClick={() => {
            onPage(undefined)
          }}
        >
          <Icon name="previous" /> First page
        </Button>
      )}
      {next && (
        <Button
          variant="secondary"
          onClick={() => {
            onPage(next)
          }}
        >
          Next page <Icon name="next" />
        </Button>
      )}
    </nav>
  )
}
