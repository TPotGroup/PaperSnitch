import { listPapers } from '@papersnitch/contracts'
import { useQuery } from '@tanstack/react-query'
import { useLocation } from '@tanstack/react-router'
import { fetchPapers } from './api/papers/list-papers.ts'
import { fetchTags } from './api/tags/list-tags.ts'
import { paperSources } from './paper-sources.ts'
import { result } from './result.ts'
import { downloadShortlist, useShortlist } from './shortlist.ts'
import { Library } from './ui/templates/library/index.tsx'

export const librarySearch = listPapers.query.omit({
  limit: true,
  source: true,
})
type Filters = ReturnType<typeof librarySearch.parse>

export function LibrarySearch({
  filters,
  onChange,
  source,
}: {
  filters: Filters
  onChange: (filters: Filters, replace?: boolean) => void
  source?: keyof typeof paperSources
}) {
  const expanded = useLocation({
    select: (location) => location.hash === 'shortlist',
  })
  const catalogue = useQuery({
    queryKey: ['tags'],
    queryFn: ({ signal }) => fetchTags(signal),
    staleTime: 300000,
  })
  const search = { ...filters, source }
  const papers = useQuery({
    queryKey: ['papers', search],
    queryFn: ({ signal }) => fetchPapers(search, signal),
  })
  const list = useShortlist(search, catalogue.data)
  return (
    <Library
      catalogue={result(catalogue)}
      results={result(papers)}
      filters={filters}
      source={source && paperSources[source]}
      shortlist={{
        ...list,
        expanded,
        onCopy: async (text) => navigator.clipboard.writeText(text),
        onDownload: downloadShortlist,
      }}
      onChange={onChange}
    />
  )
}
