import { createFileRoute } from '@tanstack/react-router'
import { FindingSearch, validateFindings } from '../finding-search.tsx'

export const Route = createFileRoute('/findings')({
  ssr: false,
  head: () => ({
    meta: [{ title: 'Independent research · PaperSnitch' }],
  }),
  validateSearch: validateFindings,
  component: FindingsPage,
})

function FindingsPage() {
  const filters = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <FindingSearch
      filters={filters}
      onSearch={(search) => {
        void navigate({ search, replace: true })
      }}
    />
  )
}
