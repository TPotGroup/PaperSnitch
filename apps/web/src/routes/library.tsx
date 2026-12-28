import { createFileRoute } from '@tanstack/react-router'
import { LibrarySearch, librarySearch } from '../library-search.tsx'

export const Route = createFileRoute('/library')({
  ssr: false,
  validateSearch: (raw) => librarySearch.parse(raw),
  component: LibraryPage,
})
function LibraryPage() {
  const filters = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <LibrarySearch
      filters={filters}
      onChange={(search, replace = false) => {
        void navigate({ search, replace, resetScroll: false })
      }}
    />
  )
}
