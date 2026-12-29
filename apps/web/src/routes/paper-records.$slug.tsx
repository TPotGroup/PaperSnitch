import { useQuery } from '@tanstack/react-query'
import { createFileRoute, notFound } from '@tanstack/react-router'
import { fetchPapers } from '../api/papers/list-papers.ts'
import audit from '../paper-link-audit.json' with { type: 'json' }
import { paperRecords } from '../paper-records.ts'
import { result } from '../result.ts'
import { PaperRecordPage } from '../ui/templates/paper-record/index.tsx'

export const Route = createFileRoute('/paper-records/$slug')({
  ssr: false,
  beforeLoad: ({ params }) => {
    const paper = paperRecords.find((entry) => entry.slug === params.slug)
    if (!paper) return notFound({ throw: true }) as never
    return { paper }
  },
  head: ({ params }) => ({
    meta: [
      {
        title:
          (paperRecords.find((entry) => entry.slug === params.slug)?.title ??
            'Paper record') + ' · PaperSnitch',
      },
    ],
  }),
  component: RecordPage,
})

function RecordPage() {
  const { paper } = Route.useRouteContext()
  const library = useQuery({
    queryKey: ['paper-record-doi', paper.doi],
    queryFn: async ({ signal }) => {
      const { papers } = await fetchPapers({ title: paper.doi }, signal, 1)
      return papers[0]?.paperId ?? null
    },
  })
  return (
    <PaperRecordPage
      paper={paper}
      library={result(library)}
      audit={audit.find((entry) => entry.doi === paper.doi)}
    />
  )
}
