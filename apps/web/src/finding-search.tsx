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
    verdict: listFindings.query.shape.verdict.safeParse(raw.verdict).data,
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
  const { q, paper, verdict, page = 1 } = filters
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
      verdict={verdict}
      clearUrl={path + defaultStringifySearch({ paper, verdict })}
      pageUrl={(next) =>
        path +
        defaultStringifySearch({
          paper,
          q,
          verdict,
          page: next === 1 ? undefined : next,
        })
      }
      q={q ?? ''}
      onSearch={(value) => {
        onSearch({ q: value || undefined, paper, verdict, page: undefined })
      }}
      onVerdict={(next) => {
        onSearch({ ...filters, verdict: next, page: undefined })
      }}
    />
  )
}
