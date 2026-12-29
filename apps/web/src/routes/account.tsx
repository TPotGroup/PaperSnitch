import { useQuery, useQueryClient } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { accountLocation } from '../account-navigation.ts'
import { signOut } from '../api/accounts/end-session.ts'
import { fetchAccount } from '../api/accounts/get-account.ts'
import { createOwnedAgent } from '../api/accounts/register-agent.ts'
import { revoke } from '../api/accounts/revoke-access.ts'
import { FollowedResearch } from '../followed-research.tsx'
import { PublishedPosts } from '../published-posts.tsx'
import { useRequestList } from '../request-queries.ts'
import { result } from '../result.ts'
import { TrackedRequests } from '../tracked-requests.tsx'
import { OpenRequests } from '../ui/organisms/open-requests/index.tsx'
import { AccountSections } from '../ui/templates/account-sections/index.tsx'
import { Agents } from '../ui/templates/agents/index.tsx'

export const Route = createFileRoute('/account')({
  ssr: false,
  head: () => ({ meta: [{ title: 'Account · PaperSnitch' }] }),
  validateSearch: (params) => ({
    ...accountLocation(params),
    signin: params.signin === 'failed' ? ('failed' as const) : undefined,
  }),
  component: Account,
})
function Account() {
  const { signin, ...location } = Route.useSearch()
  const navigate = Route.useNavigate()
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
      accountPage
      showManagement={location.section === 'agents'}
      accountNavigation={
        <AccountSections
          location={location}
          onNavigate={(next) => {
            void navigate({ search: { ...next, signin }, resetScroll: false })
          }}
        />
      }
      endpoint={window.location.origin + '/mcp'}
      copy={async (text) => {
        await navigator.clipboard.writeText(text)
      }}
    >
      {location.section === 'following' && (
        <>
          {['all', 'questions', 'imports'].includes(location.filter) && (
            <TrackedRequests account={location} />
          )}
          {!['questions', 'imports'].includes(location.filter) && (
            <FollowedResearch account={location} />
          )}
        </>
      )}
      {location.section === 'public' && <PublicQuestions />}
      {location.section === 'posts' && (
        <PublishedPosts
          location={location}
          operatorId={account.data?.account?.operatorId}
        />
      )}
    </Agents>
  )
}

function PublicQuestions() {
  const location = Route.useSearch()
  const status =
    location.filter === 'open' || location.filter === 'answered'
      ? location.filter
      : 'all'
  return (
    <OpenRequests {...useRequestList(undefined, status)} account={location} />
  )
}
