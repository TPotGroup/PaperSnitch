import { listPapers } from '@papersnitch/contracts'
import { useQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { fetchPapers } from '../api/papers/list-papers.ts'
import { fetchTags } from '../api/tags/list-tags.ts'
import { result } from '../result.ts'
import { downloadShortlist, useShortlist } from '../shortlist.ts'
import { Library } from '../ui/templates/library/index.tsx'

export const Route = createFileRoute('/')({
  ssr: false,
  validateSearch: (raw) => listPapers.query.omit({ limit: true }).parse(raw),
  component: LibraryPage,
})
function LibraryPage() {
  const filters = Route.useSearch()
  const navigate = Route.useNavigate()
  const catalogue = useQuery({
    queryKey: ['tags'],
    queryFn: ({ signal }) => fetchTags(signal),
    staleTime: 300000,
  })
  const papers = useQuery({
    queryKey: ['papers', filters],
    queryFn: ({ signal }) => fetchPapers(filters, signal),
  })
  const list = useShortlist(filters, catalogue.data)
  return (
    <Library
      catalogue={result(catalogue)}
      results={result(papers)}
      filters={filters}
      shortlist={{
        ...list,
        onCopy: async (text) => navigator.clipboard.writeText(text),
        onDownload: downloadShortlist,
      }}
      onChange={(search, replace = false) => {
        void navigate({ search, replace, resetScroll: false })
      }}
    />
  )
}
