import {
  listTrackedRequests,
  trackedRequest,
  updateTrackedRequests,
} from '@papersnitch/contracts'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { readApi } from './read.ts'
import { storedList } from './stored-list.ts'

const { useList, change } = storedList(
  'papersnitch:following',
  z.array(trackedRequest),
)
const queryKey = ['tracked-requests'] as const
type Edit = z.infer<typeof updateTrackedRequests.body>

export function editBrowserTracking(input: Exclude<Edit, { action: 'merge' }>) {
  return change((items) => {
    switch (input.action) {
      case 'follow':
        return items.some((item) => item.id === input.item.id)
          ? items
          : [input.item, ...items]
      case 'unfollow':
        return items.filter((item) => item.id !== input.id)
      case 'read':
        return items.map((item) =>
          item.kind === 'question' && item.id === input.id
            ? { ...item, seen: input.seen }
            : item,
        )
    }
  })
}

export function useTracking() {
  const local = useList()
  const cache = useQueryClient()
  const query = useQuery({
    queryKey,
    queryFn: ({ signal }) => readApi(listTrackedRequests, {}, {}, signal),
    gcTime: 0,
    staleTime: 0,
    refetchInterval: 30000,
  })
  const mutation = useMutation({
    mutationFn: async (input: Edit) => {
      const account = await cache.query({
        queryKey,
        queryFn: ({ signal }) => readApi(listTrackedRequests, {}, {}, signal),
        staleTime: 0,
      })
      if (account.items === null) {
        if (input.action === 'merge') throw Error('Sign in to save this list')
        await editBrowserTracking(input)
        return
      }
      const response = await fetch(updateTrackedRequests.path, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(updateTrackedRequests.body.parse(input)),
      })
      if (!response.ok) throw Error('Could not sync followed requests')
      const saved = updateTrackedRequests.response.parse(await response.json())
      if (!saved.items) throw Error('Sign in to sync followed requests')
      if (input.action === 'merge') {
        const copied = new Map(
          input.items.map((item) => [item.id, JSON.stringify(item)]),
        )
        await change((items) =>
          items.filter((item) => copied.get(item.id) !== JSON.stringify(item)),
        )
      }
    },
    onSettled: () => cache.invalidateQueries({ queryKey }),
  })
  async function save(input: Edit) {
    try {
      await mutation.mutateAsync(input)
    } catch {
      // The mutation exposes the error to the request list.
    }
  }
  return {
    items: query.data?.items ?? local.items,
    stored: Array.isArray(query.data?.items) || local.stored,
    signedIn: Array.isArray(query.data?.items),
    localCount: local.items.length,
    syncLoading: query.isPending,
    syncFailed: query.isError || mutation.isError,
    syncing: mutation.isPending,
    merge: () => save({ action: 'merge', items: local.items }),
    followImport: (id: string) =>
      save({ action: 'follow', item: { kind: 'import', id } }),
    followRequest: (id: string) =>
      save({ action: 'follow', item: { kind: 'question', id, seen: null } }),
    markRequestRead: (id: string, seen: string) =>
      save({ action: 'read', id, seen }),
    unfollow: (id: string) => save({ action: 'unfollow', id }),
  }
}
