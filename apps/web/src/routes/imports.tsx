import { getImportStatus } from '@papersnitch/contracts'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { fetchReceipt } from '../api/imports/get-import-status.ts'
import { submitPaper } from '../api/imports/propose-paper.ts'
import { fetchPaperDetails } from '../api/papers/get-paper.ts'
import { result } from '../result.ts'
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
  validateSearch: (raw): { job?: string } => {
    const job = jobId.safeParse(raw.job).data
    return job ? { job } : {}
  },
  component: ImportsPage,
})

function ImportsPage() {
  const { job } = Route.useSearch()
  const navigate = Route.useNavigate()
  const cache = useQueryClient()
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
    mutationFn: (input: Parameters<typeof submitPaper>[0]) =>
      submitPaper(input),
    onSuccess: async (data) => {
      cache.setQueryData(['receipt', data.jobId], data)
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
      lastJob={job ? undefined : lastJob()}
      receipt={job ? result(receipt) : undefined}
      paper={paperId ? result(paper) : undefined}
      submission={
        submit.isPending ? 'pending' : submit.isError ? 'failed' : 'idle'
      }
      onSubmit={(input) => {
        submit.mutate(input)
      }}
    />
  )
}
