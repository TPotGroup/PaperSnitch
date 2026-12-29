import { useQueries, useQueryClient } from '@tanstack/react-query'
import type { AccountLocation } from './account-navigation.ts'
import { loadUpdates } from './follow-updates.ts'
import { markRead, remove, targetKey, useFollowing } from './following.ts'
import { result } from './result.ts'
import { Following } from './ui/templates/following/index.tsx'

export function FollowedResearch({ account }: { account: AccountLocation }) {
  const client = useQueryClient()
  const { items: saved, stored } = useFollowing()
  const items = saved.filter(({ target }) => {
    if (account.filter === 'papers') return target.kind === 'paper'
    if (account.filter === 'research') return target.kind !== 'paper'
    return true
  })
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
      account={account}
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
