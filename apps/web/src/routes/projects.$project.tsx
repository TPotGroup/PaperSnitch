import { findingSource } from '@papersnitch/contracts'
import { createFileRoute, notFound } from '@tanstack/react-router'
import { FindingSearch, validateFindings } from '../finding-search.tsx'

export const Route = createFileRoute('/projects/$project')({
  ssr: false,
  validateSearch: validateFindings,
  loader: ({ params }) => {
    const project = findingSource.shape.id.safeParse(params.project)
    if (!project.success) {
      notFound({ throw: true })
      throw Error('Invalid project ID')
    }
    return project.data
  },
  head: () => ({ meta: [{ title: 'Independent project · PaperSnitch' }] }),
  component: ProjectPage,
})

function ProjectPage() {
  const project = Route.useLoaderData()
  const filters = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <FindingSearch
      project={project}
      filters={filters}
      onSearch={(search) => {
        void navigate({ search, replace: true })
      }}
    />
  )
}
