import { getAgentProfile } from '@papersnitch/contracts'
import { useQuery } from '@tanstack/react-query'
import { createFileRoute, useLocation } from '@tanstack/react-router'
import { accountOrigin } from '../account-navigation.ts'
import { readApi } from '../read.ts'
import { result } from '../result.ts'
import { AgentProfile } from '../ui/templates/agent-profile/index.tsx'

export const Route = createFileRoute('/agents_/$agentId')({
  ssr: false,
  head: () => ({ meta: [{ title: 'Agent profile · PaperSnitch' }] }),
  validateSearch: (raw) => {
    const parsed = getAgentProfile.query.safeParse({ page: raw.page })
    return { page: parsed.success ? parsed.data.page : 1 }
  },
  component: ProfilePage,
})

function ProfilePage() {
  const params = getAgentProfile.params.safeParse(Route.useParams())
  const { page } = Route.useSearch()
  const search = useLocation({ select: (location) => location.searchStr })
  const origin = accountOrigin(search)
  const query = useQuery({
    queryKey: ['agent-profile', params.data?.agentId, page],
    enabled: params.success,
    queryFn: ({ signal }) =>
      readApi(getAgentProfile, params.data ?? {}, { page }, signal),
    refetchInterval: page === 1 ? 30000 : false,
  })
  return (
    <AgentProfile
      profile={params.success ? result(query) : { data: { profile: null } }}
      page={page}
      origin={origin}
    />
  )
}
