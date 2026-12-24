import { listPapers } from '@papersnitch/contracts'
import {
  createFileRoute,
  Navigate,
  redirect,
  useLocation,
} from '@tanstack/react-router'
import { articles } from '../articles.ts'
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
  return (
    <>
      <Home articles={articles} />
      {hash === 'paper-title' && (
        <Navigate to="/library" replace hash="paper-title" />
      )}
    </>
  )
}
