import { useQueries, useQueryClient } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { loadUpdates } from '../follow-updates.ts'
import { markRead, remove, targetKey, useFollowing } from '../following.ts'
import { result } from '../result.ts'
import { Following } from '../ui/templates/following/index.tsx'

export const Route = createFileRoute('/following')({
  ssr: false,
  head: () => ({ meta: [{ title: 'Following · PaperSnitch' }] }),
  component: FollowingPage,
})

function FollowingPage() {
  const client = useQueryClient()
  const { items, stored } = useFollowing()
  const updates = useQueries({
    queries: items.map(({ target, started, id }) => ({
      queryKey: ['follow', targetKey(target), id ?? started],
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        loadUpdates(client, target, signal),
      staleTime: 0,
      refetchInterval: 30000,
    })),
  })
  return (
    <Following
      stored={stored}
      items={items.map((item, index) => {
        const query = updates[index]
        return { item, result: query ? result(query) : { loading: true } }
      })}
      refreshing={updates.some((query) => query.isFetching)}
      onRead={markRead}
      onRemove={remove}
      onRefresh={() => {
        for (const query of updates) void query.refetch()
      }}
    />
  )
}
