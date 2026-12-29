import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useCallback, useState } from 'react'
import { sendRequest } from './api/requests/create-request.ts'
import { fetchRequests } from './api/requests/list-requests.ts'
import { useTracking } from './tracking.ts'
import type { Paper } from './ui/data.ts'
import type { OpenRequestsProps } from './ui/organisms/open-requests/index.tsx'
import type { PaperRequestsProps } from './ui/organisms/paper-requests/index.tsx'
import type { ReaderLocation } from './ui/reader.ts'

export function useRequestList(
  paperId?: string,
  status?: 'open' | 'answered' | 'all',
): OpenRequestsProps {
  const query = useInfiniteQuery({
    queryKey: ['requestList', paperId, status],
    refetchInterval: 30000,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ signal, pageParam }) =>
      fetchRequests(paperId, pageParam, signal, status),
    getNextPageParam: (last) => last.nextCursor,
  })
  return {
    requests: query.isError
      ? {
          retry: () => {
            void query.refetch()
          },
        }
      : query.data
        ? { data: query.data.pages.flatMap((page) => page.requests) }
        : { loading: true },
    onMore: query.hasNextPage
      ? () => {
          void query.fetchNextPage()
        }
      : undefined,
    loadingMore: query.isFetchingNextPage,
  }
}

export function useAsk() {
  const { followRequest } = useTracking()
  const navigate = useNavigate()
  const cache = useQueryClient()
  return useMutation({
    mutationFn: sendRequest,
    onSuccess: async (data) => {
      await followRequest(data.requestId)
      void cache.invalidateQueries({ queryKey: ['requestList'] })
      cache.setQueryData(['request', data.requestId], data)
      await navigate({ to: '/requests', search: { request: data.requestId } })
    },
  })
}

export function usePaperRequests(
  paper: Paper | undefined,
  { paperId, page = 1, excerpt }: ReaderLocation,
): PaperRequestsProps | undefined {
  const open = useRequestList(paperId)
  const ask = useAsk()
  const key = [paper?.versionId, page, excerpt?.join('-')].join('/')
  const [selection, setSelection] = useState<{
    key: string
    range: ReaderLocation['excerpt']
  }>()
  const onSelection = useCallback(
    (range: ReaderLocation['excerpt']) => {
      setSelection(range ? { key, range } : undefined)
    },
    [key],
  )
  if (selection && selection.key !== key) setSelection(undefined)
  if (!paper || page > paper.pageCount) return undefined
  const { versionId } = paper
  const range = selection?.range ?? excerpt
  const text = paper.pages.find((item) => item.page === page)?.text
  const quotation =
    range && text && range[1] <= text.length ? text.slice(...range) : undefined
  return {
    passage: quotation?.trim()
      ? { versionId, page, excerpt: range, quotation }
      : { versionId, page },
    open,
    submission: ask.isPending ? 'pending' : ask.isError ? 'failed' : 'idle',
    onSelection,
    onAsk: (question, passage) => {
      ask.mutate({ paperId, passage, question })
    },
  }
}
