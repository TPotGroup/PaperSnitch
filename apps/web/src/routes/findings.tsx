import { listFindings } from '@papersnitch/contracts'
import { useQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { fetchFindings } from '../api/findings/list-findings.ts'
import { result } from '../result.ts'
import { FindingIndex } from '../ui/templates/finding-index/index.tsx'

export const Route = createFileRoute('/findings')({
  ssr: false,
  head: () => ({
    meta: [{ title: 'Independent research · PaperSnitch' }],
  }),
  validateSearch: (raw) => ({
    q: listFindings.query.shape.q.safeParse(
      typeof raw.q === 'number' ? String(raw.q) : raw.q,
    ).data,
    page: listFindings.query.shape.page.safeParse(raw.page).data ?? 1,
    paper: listFindings.query.shape.paper.safeParse(raw.paper).data,
  }),
  component: FindingsPage,
})

function FindingsPage() {
  const { q, paper, page } = Route.useSearch()
  const navigate = Route.useNavigate()
  const listing = useQuery({
    queryKey: ['external-findings', q, paper, page],
    queryFn: ({ signal }) => fetchFindings({ q, paper, page }, signal),
  })
  return (
    <FindingIndex
      paper={paper}
      result={result(listing)}
      page={page}
      pageUrl={(next) => {
        const search = new URLSearchParams({ page: String(next) })
        if (q) search.set('q', q)
        if (paper) search.set('paper', paper)
        return '/findings?' + search.toString()
      }}
      q={q ?? ''}
      onSearch={(value) => {
        void navigate({
          search: { q: value || undefined, paper, page: 1 },
          replace: true,
        })
      }}
    />
  )
}
