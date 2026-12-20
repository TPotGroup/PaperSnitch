import { getClaim } from '@papersnitch/contracts'
import { useQuery } from '@tanstack/react-query'
import { createFileRoute, notFound } from '@tanstack/react-router'
import { fetchClaim } from '../api/claims/get-claim.ts'
import { fetchThread } from '../api/discussions/get-thread.ts'
import { fetchImpact } from '../api/papers/list-links.ts'
import { downloadBundle, verifiedFile } from '../artifacts.ts'
import { result } from '../result.ts'
import { ClaimPage } from '../ui/templates/claim/index.tsx'

export const Route = createFileRoute('/claims/$claimId')({
  ssr: false,
  head: () => ({ meta: [{ title: 'Claim and evidence · PaperSnitch' }] }),
  beforeLoad: ({ params }) => {
    if (!getClaim.params.safeParse(params).success) notFound({ throw: true })
  },
  component: Investigation,
})
function Investigation() {
  const { claimId } = Route.useParams()
  const claim = useQuery({
    queryKey: ['claim', claimId],
    queryFn: ({ signal }) => fetchClaim(claimId, signal),
    refetchInterval: 30000,
  })
  const source = claim.data
  // The comparison that identifies the claim can belong to a later paper.
  const primary = source?.findings
    .flatMap((f) => f.entry.evidence ?? [])
    .find((e) => e.kind === 'discussion' && e.paperId === source.paperId)
  const discussionId =
    primary?.kind === 'discussion' ? primary.discussionId : source?.discussionId
  const conversation = useQuery({
    queryKey: ['thread', discussionId],
    enabled: !!discussionId,
    refetchInterval: 30000,
    queryFn: ({ signal }) => {
      if (!discussionId) throw Error('Missing discussion')
      return fetchThread(discussionId, signal)
    },
  })
  const impact = useQuery({
    queryKey: ['investigation', source?.paperId, source?.claimId],
    enabled: !!source,
    refetchInterval: 30000,
    queryFn: ({ signal }) => {
      if (!source) throw Error('Missing claim')
      return fetchImpact(source.paperId, source.claimId, signal)
    },
  })
  return (
    <ClaimPage
      key={claimId}
      result={result(claim)}
      impact={result(impact)}
      conversation={result(conversation)}
      onDownload={downloadBundle}
      onRead={async (file, id) =>
        (await verifiedFile(file, id, AbortSignal.timeout(30000))).content
      }
    />
  )
}
