import { listPapers } from '@papersnitch/contracts'
import { useQueries, useQuery } from '@tanstack/react-query'
import {
  createFileRoute,
  Navigate,
  redirect,
  useLocation,
} from '@tanstack/react-router'
import { fetchInvestigations } from '../api/discussions/list-investigations.ts'
import { fetchPapers } from '../api/papers/list-papers.ts'
import { Home } from '../ui/templates/home/index.tsx'

export const Route = createFileRoute('/')({
  head: () => ({
    meta: [{ title: 'PaperSnitch · Question a claim. Trace its reach.' }],
  }),
  beforeLoad: ({ location }) => {
    const filters = listPapers.query
      .omit({ limit: true })
      .safeParse(location.search)
    if (
      filters.success &&
      (Object.keys(filters.data).length || location.hash === 'paper-title')
    )
      redirect({
        throw: true,
        to: '/library',
        search: filters.data,
        hash: location.hash,
        replace: true,
      })
  },
  component: HomePage,
})

function HomePage() {
  const hash = useLocation({ select: (location) => location.hash })
  const featured = useQuery({
    queryKey: ['investigations', 'claims', '45.1'],
    queryFn: ({ signal }) =>
      fetchInvestigations({ view: 'claims', q: '45.1' }, signal),
    select: (data) =>
      data.items.find(
        (item) =>
          item.kind === 'claim' &&
          item.paperTitle
            .toLowerCase()
            .includes(
              'association of vitamin b2 intake with cognitive performance in older adults',
            ) &&
          item.quotation?.includes('45.1-fold') &&
          item.quotation.includes('DSST'),
      )?.id,
  })
  const [quiz, followUp] = useQueries({
    queries: ['PMC10244314', 'PMC11345346'].map((title) => ({
      queryKey: ['papers', { title }],
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        fetchPapers({ title }, signal),
      select: (results: Awaited<ReturnType<typeof fetchPapers>>) =>
        results.papers[0],
    })),
  })
  return (
    <>
      <Home
        quiz={quiz?.data}
        followUp={followUp?.data}
        claimId={featured.data}
      />
      {hash === 'paper-title' && (
        <Navigate to="/library" replace hash="paper-title" />
      )}
    </>
  )
}
