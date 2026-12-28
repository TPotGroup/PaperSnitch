import { listInvestigations, listLinks, paperId } from '@papersnitch/contracts'
import { useQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { fetchInvestigations } from '../api/discussions/list-investigations.ts'
import { fetchImpact } from '../api/papers/list-links.ts'
import { result } from '../result.ts'
import { Investigations } from '../ui/templates/investigations/index.tsx'

const fields = listInvestigations.query.shape
export const Route = createFileRoute('/investigations')({
  ssr: false,
  head: () => ({ meta: [{ title: 'Investigations · PaperSnitch' }] }),
  validateSearch: (raw) => {
    const view = fields.view.safeParse(raw.view).data
    const checks: 'followup' | 'open' | undefined =
      raw.checks === 'followup' || raw.checks === 'open'
        ? raw.checks
        : undefined
    return {
      view: view ?? ('claims' as const),
      q: fields.q.safeParse(raw.q).data,
      verdict:
        view === 'discussions'
          ? undefined
          : fields.verdict.safeParse(raw.verdict).data,
      cursor: fields.cursor.safeParse(raw.cursor).data,
      paper: paperId.safeParse(raw.paper).data,
      claim: listLinks.query.shape.claim.safeParse(raw.claim).data,
      checks,
    }
  },
  component: InvestigationsPage,
})
function InvestigationsPage() {
  const { view, q, verdict, cursor, paper, claim, checks } = Route.useSearch()
  const navigate = Route.useNavigate()
  const listing = useQuery({
    queryKey: ['investigations', view, q, verdict, cursor],
    queryFn: ({ signal }) =>
      fetchInvestigations({ view, q, verdict, cursor }, signal),
    refetchInterval: 30000,
  })
  const first = listing.data?.items[0]
  const selected = paper && claim ? { paperId: paper, id: claim } : first
  const source = selected?.paperId
  const anchor = selected?.id
  const enabled = view === 'claims' && !!source && !!anchor
  const impact = useQuery({
    queryKey: ['investigation', source, anchor],
    enabled,
    refetchInterval: 30000,
    queryFn: async ({ signal }) => {
      if (!source || !anchor) throw Error('Missing claim')
      return fetchImpact(source, anchor, signal)
    },
  })
  function show(
    text: string | undefined,
    next: string | undefined,
    choice: typeof verdict,
  ) {
    void navigate({
      search: {
        view,
        q: text || undefined,
        verdict: choice,
        cursor: next,
        paper: undefined,
        claim: undefined,
        checks: undefined,
      },
      hash: 'passages',
    })
  }
  return (
    <Investigations
      view={view}
      q={q}
      verdict={verdict}
      cursor={cursor}
      selected={anchor}
      checks={checks}
      results={result(listing)}
      impact={enabled ? result(impact) : undefined}
      onSearch={(text) => {
        show(text, undefined, verdict)
      }}
      onPage={(next) => {
        show(q, next, verdict)
      }}
      onVerdict={(choice) => {
        show(q, undefined, choice)
      }}
    />
  )
}
