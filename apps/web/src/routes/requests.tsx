import { requestId } from '@papersnitch/contracts'
import { createFileRoute } from '@tanstack/react-router'
import { useRequestList } from '../request-queries.ts'
import { TrackedRequests } from '../tracked-requests.tsx'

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
  return <TrackedRequests request={request} open={useRequestList()} />
}
