import { requestId } from '@papersnitch/contracts'
import { useQueries } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { fetchReceipt } from '../api/imports/get-import-status.ts'
import { fetchRequest } from '../api/requests/get-request.ts'
import { useRequestList } from '../request-queries.ts'
import { result } from '../result.ts'
import { useTracking } from '../tracking.ts'
import { Button } from '../ui/atoms/button/index.tsx'
import { Text } from '../ui/atoms/text/index.tsx'
import { Feedback } from '../ui/molecules/feedback/index.tsx'
import {
  Requests,
  RequestsSignIn,
  RequestsStart,
} from '../ui/templates/requests/index.tsx'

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
  const tracking = useTracking()
  const { items, stored, followRequest, markRequestRead, unfollow } = tracking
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
      notice={
        !stored && (
          <Feedback
            state="warning"
            messages={{
              warning:
                'This browser could not save your list. Copy each link to keep it.',
            }}
          />
        )
      }
      followedFooter={
        <RequestAccount tracking={tracking}>
          {!ids.length && !jobs.length && <RequestsStart />}
        </RequestAccount>
      }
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
      onFollow={(id) => {
        void followRequest(id)
      }}
      onRead={(id, seen, href) => {
        void markRequestRead(id, seen).then(() => {
          if (href) window.location.assign(href)
        })
      }}
      onRemove={(id) => {
        void unfollow(id)
      }}
      copy={async (path) => {
        await navigator.clipboard.writeText(
          new URL(path, window.location.origin).href,
        )
      }}
    />
  )
}

function RequestAccount({
  tracking,
  children,
}: {
  tracking: ReturnType<typeof useTracking>
  children: ReactNode
}) {
  return (
    <>
      {tracking.syncLoading ? (
        <Text role="status">Loading followed requests…</Text>
      ) : (
        children
      )}
      {tracking.syncFailed && (
        <Feedback
          state="warning"
          messages={{
            warning: 'Could not sync your followed list. Try again.',
          }}
        />
      )}
      {!tracking.syncLoading &&
        (tracking.signedIn ? (
          !!tracking.localCount && (
            <Button
              style={{ justifySelf: 'end' }}
              variant="secondary"
              disabled={tracking.syncing}
              onClick={() => {
                void tracking.merge()
              }}
            >
              Save browser follows to your account
            </Button>
          )
        ) : (
          <RequestsSignIn />
        ))}
    </>
  )
}
