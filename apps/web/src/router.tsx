import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createRouter } from '@tanstack/react-router'
import { recordPageView } from './analytics.ts'
import { StartFollowing, type Target } from './following.ts'
import { routeTree } from './routeTree.gen.ts'

export function getRouter() {
  const client = new QueryClient({
    defaultOptions: { queries: { staleTime: 15000, retry: 1 } },
  })
  async function baseline(target: Target) {
    const { loadUpdates } = await import('./follow-updates.ts')
    const updates = await loadUpdates(
      client,
      target,
      AbortSignal.timeout(15000),
    )
    return updates.map((update) => update.stamp)
  }
  const router = createRouter({
    routeTree,
    scrollRestoration: true,
    Wrap: ({ children }) => (
      <QueryClientProvider client={client}>
        <StartFollowing value={baseline}>{children}</StartFollowing>
      </QueryClientProvider>
    ),
  })
  if (typeof window !== 'undefined')
    router.subscribe('onResolved', recordPageView)
  return router
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>
  }
}
