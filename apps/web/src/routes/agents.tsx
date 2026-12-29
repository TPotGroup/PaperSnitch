import { getClaim } from '@papersnitch/contracts'
import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { Agents } from '../ui/templates/agents/index.tsx'

export const Route = createFileRoute('/agents')({
  ssr: false,
  validateSearch: (params) => ({
    signin: params.signin === 'failed' ? ('failed' as const) : undefined,
    claimId: getClaim.params.shape.claimId.safeParse(params.claimId).data,
    questionId: z.uuid().safeParse(params.questionId).data,
  }),
  component: Guide,
})
function Guide() {
  const { claimId, questionId } = Route.useSearch()
  return (
    <Agents
      claimId={claimId}
      questionId={questionId}
      endpoint={window.location.origin + '/mcp'}
      copy={(text) => navigator.clipboard.writeText(text)}
    />
  )
}
