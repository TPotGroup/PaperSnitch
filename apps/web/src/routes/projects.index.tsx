import { useQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { fetchFindings } from '../api/findings/list-findings.ts'
import { result } from '../result.ts'
import { projectProfiles } from '../ui/project-profiles.ts'
import { ResearchDirectory } from '../ui/templates/research-directory/index.tsx'

export const Route = createFileRoute('/projects/')({
  ssr: false,
  head: () => ({ meta: [{ title: 'Independent projects · PaperSnitch' }] }),
  component: ProjectsPage,
})

function ProjectsPage() {
  const projects = useQuery({
    queryKey: ['external-projects'],
    queryFn: async ({ signal }) => {
      const { sources } = await fetchFindings({ page: 1, limit: 1 }, signal)
      return sources.map(({ id, name }) => ({
        name,
        href: '/projects/' + id,
        ...projectProfiles[id],
      }))
    },
  })
  return <ResearchDirectory kind="project" entries={result(projects)} />
}
