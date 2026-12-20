import { requestId } from '@papersnitch/contracts'
import { useQueries } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { fetchReceipt } from '../api/imports/get-import-status.ts'
import { fetchRequest } from '../api/requests/get-request.ts'
import { useRequestList } from '../request-queries.ts'
import { result } from '../result.ts'
import {
  followRequest,
  markRequestRead,
  unfollow,
  useTracking,
} from '../tracking.ts'
import { Requests } from '../ui/templates/requests/index.tsx'

export const Route = createFileRoute('/requests')({
  ssr: false,
  validateSearch: (raw): { request?: string } => {
    const id = requestId.safeParse(raw.request).data
    return id ? { request: id } : {}
  },
  component: RequestsPage,
})

function RequestsPage() {
  const { request } = Route.useSearch()
  const { items, stored } = useTracking()
  const followed = items.filter((item) => item.kind === 'question')
  const ids = followed.map((item) => item.id).filter((id) => id !== request)
  if (request) ids.unshift(request)
  const jobs = items.filter((item) => item.kind === 'import')
  const open = useRequestList()
  const questions = useQueries({
    queries: ids.map((id) => ({
      queryKey: ['request', id],
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        fetchRequest(id, signal),
      refetchInterval: 30000,
    })),
  })
  const imports = useQueries({
    queries: jobs.map(({ id }) => ({
      queryKey: ['receipt', id],
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        fetchReceipt(id, signal),
      refetchInterval: 30000,
    })),
  })
  return (
    <Requests
      selected={request}
      stored={stored}
      questions={questions.map((query, index) => ({
        id: ids[index] ?? '',
        seen: followed.find((item) => item.id === ids[index])?.seen,
        result: result(query),
      }))}
      imports={imports.map((query, index) => ({
        id: jobs[index]?.id ?? '',
        result: result(query),
      }))}
      open={open}
      onFollow={followRequest}
      onRead={(id, seen, href) => {
        void markRequestRead(id, seen).then(() => {
          if (href) window.location.assign(href)
        })
      }}
      onRemove={unfollow}
      copy={async (path) => {
        await navigator.clipboard.writeText(
          new URL(path, window.location.origin).href,
        )
      }}
    />
  )
}
