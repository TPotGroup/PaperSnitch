import { createFileRoute } from '@tanstack/react-router'
import { paperSources } from '../paper-sources.ts'
import { ResearchDirectory } from '../ui/templates/research-directory/index.tsx'

export const Route = createFileRoute('/sources/')({
  head: () => ({ meta: [{ title: 'Paper sources · PaperSnitch' }] }),
  component: () => (
    <ResearchDirectory
      kind="source"
      entries={{
        data: Object.entries(paperSources).map(([id, source]) => ({
          ...source,
          href: '/sources/' + id,
        })),
      }}
    />
  ),
})
