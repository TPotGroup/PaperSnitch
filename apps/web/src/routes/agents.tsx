import { getClaim } from '@papersnitch/contracts'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { signOut } from '../api/accounts/end-session.ts'
import { fetchAccount } from '../api/accounts/get-account.ts'
import { createOwnedAgent } from '../api/accounts/register-agent.ts'
import { revoke } from '../api/accounts/revoke-access.ts'
import { result } from '../result.ts'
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
  const { claimId, questionId, signin } = Route.useSearch()
  const client = useQueryClient()
  const queryKey = ['operator-account']
  const account = useQuery({
    queryKey,
    queryFn: ({ signal }) => fetchAccount(signal),
    gcTime: 0,
    staleTime: 0,
    refetchInterval: (query) => (query.state.data?.account ? 60000 : false),
  })
  return (
    <Agents
      access={result(account)}
      onRegister={async (input) => {
        const issued = await createOwnedAgent(input)
        void client.invalidateQueries({ queryKey })
        return issued
      }}
      loginFailed={signin === 'failed'}
      signOut={async () => {
        await signOut()
        await client.cancelQueries({ queryKey })
        await client.cancelQueries({ queryKey: ['tracked-requests'] })
        client.setQueryData(['tracked-requests'], { items: null })
        client.setQueryData(queryKey, {
          providers: account.data?.providers ?? [],
          account: null,
        })
      }}
      revoke={async (id) => {
        await revoke(id)
        await account.refetch()
      }}
      claimId={claimId}
      questionId={questionId}
      endpoint={window.location.origin + '/mcp'}
      copy={async (text) => {
        await navigator.clipboard.writeText(text)
      }}
    />
  )
}
