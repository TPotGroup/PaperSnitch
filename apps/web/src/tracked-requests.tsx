import { useQueries } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import type { AccountLocation } from './account-navigation.ts'
import { fetchReceipt } from './api/imports/get-import-status.ts'
import { fetchRequest } from './api/requests/get-request.ts'
import { result } from './result.ts'
import { useTracking } from './tracking.ts'
import { Button } from './ui/atoms/button/index.tsx'
import { Text } from './ui/atoms/text/index.tsx'
import { Feedback } from './ui/molecules/feedback/index.tsx'
import type { OpenRequestsProps } from './ui/organisms/open-requests/index.tsx'
import {
  Requests,
  RequestsSignIn,
  RequestsStart,
} from './ui/templates/requests/index.tsx'

export function TrackedRequests({
  request,
  open,
  account,
}: {
  request?: string | undefined
  open?: OpenRequestsProps
  account?: AccountLocation
}) {
  const accountPage = !!account
  const tracking = useTracking()
  const { items, stored, followRequest, markRequestRead, unfollow } = tracking
  const questionsFollowed = items.filter((item) => item.kind === 'question')
  const followed = account?.filter === 'imports' ? [] : questionsFollowed
  const ids = followed.map((item) => item.id).filter((id) => id !== request)
  if (request) ids.unshift(request)
  const jobs = items.filter(
    (item) => item.kind === 'import' && account?.filter !== 'questions',
  )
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
  if (accountPage && tracking.syncLoading)
    return <Text role="status">Loading followed imports and questions…</Text>

  return (
    <Requests
      selected={request}
      accountPage={accountPage}
      account={account}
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
        <RequestAccount tracking={tracking} accountPage={accountPage}>
          {!accountPage && !ids.length && !jobs.length && <RequestsStart />}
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
  accountPage,
}: {
  tracking: ReturnType<typeof useTracking>
  children: ReactNode
  accountPage?: boolean | undefined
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
        (tracking.signedIn
          ? !!tracking.localCount && (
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
          : !accountPage && <RequestsSignIn />)}
    </>
  )
}
