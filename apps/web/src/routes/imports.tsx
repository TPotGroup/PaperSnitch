import { getImportStatus, reference } from '@papersnitch/contracts'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createFileRoute, useLocation } from '@tanstack/react-router'
import { fetchReceipt } from '../api/imports/get-import-status.ts'
import { submitPaper } from '../api/imports/propose-paper.ts'
import { fetchPaperDetails } from '../api/papers/get-paper.ts'
import { fetchPapers } from '../api/papers/list-papers.ts'
import { useAsk } from '../request-queries.ts'
import { result } from '../result.ts'
import { useTracking } from '../tracking.ts'
import type { Submission } from '../ui/organisms/import-form/index.tsx'
import { Imports } from '../ui/templates/imports/index.tsx'

const jobId = getImportStatus.params.shape.jobId
const lastImport = 'papersnitch:lastImport'

function lastJob() {
  try {
    return jobId.safeParse(sessionStorage.getItem(lastImport)).data
  } catch {
    return undefined
  }
}

export const Route = createFileRoute('/imports')({
  ssr: false,
  validateSearch: (raw): { job?: string; ref?: string } => {
    const job = jobId.safeParse(raw.job).data
    const ref = reference.safeParse(raw.ref).data
    return job ? { job } : ref ? { ref } : {}
  },
  component: ImportsPage,
})

function lookup(ref: string) {
  const filters = { title: ref }
  return {
    queryKey: ['papers', filters],
    queryFn: ({ signal }: { signal: AbortSignal }) =>
      fetchPapers(filters, signal),
  }
}

class LookupError extends Error {}

function ImportsPage() {
  const { job, ref } = Route.useSearch()
  const navigate = Route.useNavigate()
  const ask = useAsk()
  const { items, stored, followImport, unfollow } = useTracking()
  const following = items.some((item) => item.id === job)
  const showQuestion = useLocation({
    select: (location) => location.hash === 'ask',
  })
  const cache = useQueryClient()
  const matches = useQuery({ ...lookup(ref ?? ''), enabled: !!ref })
  const receipt = useQuery({
    queryKey: ['receipt', job],
    enabled: !!job,
    queryFn: ({ signal }) => fetchReceipt(job ?? '', signal),
    refetchInterval: ({ state: { data } }) =>
      data?.state === 'queued' || data?.state === 'retry' ? 3000 : false,
  })
  const paperId =
    receipt.data && 'paperId' in receipt.data ? receipt.data.paperId : undefined
  const paper = useQuery({
    queryKey: ['paperDetails', paperId],
    enabled: !!paperId,
    queryFn: ({ signal }) => fetchPaperDetails(paperId ?? '', signal),
  })
  const submit = useMutation({
    mutationFn: async ({
      input,
      revision,
    }: {
      input: Submission
      revision: boolean
    }) => {
      if (!revision) {
        const found = await cache
          .query({ ...lookup(input.ref), staleTime: 0 })
          .catch(() => {
            throw new LookupError()
          })
        if (found.papers.length) return { ref: input.ref }
      }
      return submitPaper(input)
    },
    onSuccess: async (data) => {
      if (!('jobId' in data)) {
        await navigate({ search: { ref: data.ref }, resetScroll: false })
        return
      }
      cache.setQueryData(['receipt', data.jobId], data)
      await followImport(data.jobId)
      try {
        sessionStorage.setItem(lastImport, data.jobId)
      } catch {
        // The status URL still works when the browser blocks storage.
      }
      await navigate({ search: { job: data.jobId }, resetScroll: false })
    },
  })
  return (
    <Imports
      initialRef={ref}
      ask={showQuestion}
      tracking={{
        stored,
        following,
        onToggle: () => {
          if (job) {
            if (following) void unfollow(job)
            else void followImport(job)
          }
        },
      }}
      lookup={ref ? result(matches) : undefined}
      lastJob={job ? undefined : lastJob()}
      receipt={job ? result(receipt) : undefined}
      paper={paperId ? result(paper) : undefined}
      submission={
        ask.isPending || submit.isPending
          ? 'pending'
          : ask.isError
            ? 'question-failed'
            : submit.error instanceof LookupError
              ? 'lookup-failed'
              : submit.isError
                ? 'failed'
                : 'idle'
      }
      onSubmit={(input, mode) => {
        if (input.question) {
          submit.reset()
          ask.mutate({ ref: input.ref, question: input.question })
          return
        }
        ask.reset()
        submit.mutate({ input, revision: mode === 'revision' })
      }}
      origin={window.location.origin}
      copy={async (text) => {
        await navigator.clipboard.writeText(text)
      }}
    />
  )
}
