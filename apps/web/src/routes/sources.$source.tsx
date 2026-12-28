import { paperSourceId } from '@papersnitch/contracts'
import { createFileRoute, notFound } from '@tanstack/react-router'
import { LibrarySearch, librarySearch } from '../library-search.tsx'
import { paperSources } from '../paper-sources.ts'

export const Route = createFileRoute('/sources/$source')({
  ssr: false,
  validateSearch: (raw) => librarySearch.strip().parse(raw),
  loader: ({ params }) => {
    const parsed = paperSourceId.safeParse(params.source)
    if (!parsed.success) {
      notFound({ throw: true })
      throw Error('Unknown paper source')
    }
    return parsed.data
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [{ title: paperSources[loaderData].name + ' · PaperSnitch' }]
      : [],
  }),
  component: SourcePage,
})

function SourcePage() {
  const source = Route.useLoaderData()
  const filters = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <LibrarySearch
      source={source}
      filters={filters}
      onChange={(search, replace = false) => {
        void navigate({ search, replace, resetScroll: false })
      }}
    />
  )
}
