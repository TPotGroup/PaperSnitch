import { listFindings } from '@papersnitch/contracts'
import { useQuery } from '@tanstack/react-query'
import { defaultStringifySearch } from '@tanstack/react-router'
import { fetchFindings } from './api/findings/list-findings.ts'
import { result } from './result.ts'
import { FindingIndex } from './ui/templates/finding-index/index.tsx'

export function validateFindings(raw: Record<string, unknown>) {
  const page = listFindings.query.shape.page.safeParse(raw.page).data
  return {
    q: listFindings.query.shape.q.safeParse(
      typeof raw.q === 'number' ? String(raw.q) : raw.q,
    ).data,
    page: page === 1 ? undefined : page,
    paper: listFindings.query.shape.paper.safeParse(raw.paper).data,
  }
}

type Filters = ReturnType<typeof validateFindings>

export function FindingSearch({
  filters,
  project,
  onSearch,
}: {
  filters: Filters
  project?: string
  onSearch: (filters: Filters) => void
}) {
  const { q, paper, page = 1 } = filters
  const search = { ...filters, page, source: project }
  const listing = useQuery({
    queryKey: ['external-findings', search],
    queryFn: ({ signal }) => fetchFindings(search, signal),
  })
  const path = project ? '/projects/' + project : '/findings'
  return (
    <FindingIndex
      project={project}
      paper={paper}
      result={result(listing)}
      page={page}
      clearUrl={path + defaultStringifySearch({ paper })}
      pageUrl={(next) =>
        path +
        defaultStringifySearch({
          paper,
          q,
          page: next === 1 ? undefined : next,
        })
      }
      q={q ?? ''}
      onSearch={(value) => {
        onSearch({ q: value || undefined, paper, page: undefined })
      }}
    />
  )
}
