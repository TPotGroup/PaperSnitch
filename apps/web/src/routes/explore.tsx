import { useQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { fetchPapers } from '../api/papers/list-papers.ts'
import { result } from '../result.ts'
import { Explore } from '../ui/templates/explore/index.tsx'

export const Route = createFileRoute('/explore')({
  head: () => ({ meta: [{ title: 'Explore · PaperSnitch' }] }),
  component: ExplorePage,
})

function ExplorePage() {
  const subjects = useQuery({
    queryKey: ['explore', 'category-counts'],
    queryFn: ({ signal }) => fetchPapers({}, signal, 1),
    select: ({ categoryCounts }) => categoryCounts ?? {},
    staleTime: 300000,
  })
  return <Explore subjects={result(subjects)} />
}
