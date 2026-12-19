import { getImportStatus, listImports } from '@papersnitch/contracts'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { fetchReceipt } from '../api/imports/get-import-status.ts'
import { fetchQueue } from '../api/imports/list-imports.ts'
import { submitPaper } from '../api/imports/propose-paper.ts'
import { result } from '../result.ts'
import { Imports } from '../ui/templates/imports/index.tsx'

export const Route = createFileRoute('/imports')({
  ssr: false,
  validateSearch: (raw) =>
    listImports.query
      .omit({ limit: true })
      .extend({ job: getImportStatus.params.shape.jobId.optional() })
      .parse(raw),
  component: ImportsPage,
})
function ImportsPage() {
  const filters = Route.useSearch()
  const { job, ...params } = filters
  const navigate = Route.useNavigate()
  const cache = useQueryClient()
  const queue = useQuery({
    queryKey: ['imports', params],
    queryFn: ({ signal }) => fetchQueue(params, signal),
    refetchInterval: 10000,
  })
  const receipt = useQuery({
    queryKey: ['receipt', job],
    enabled: !!job,
    queryFn: ({ signal }) => fetchReceipt(job ?? '', signal),
    refetchInterval: ({ state: { data } }) =>
      data?.state === 'queued' || data?.state === 'retry' ? 3000 : false,
  })
  const submit = useMutation({
    mutationFn: (input: Parameters<typeof submitPaper>[0]) =>
      submitPaper(input),
    onSuccess: async (data) => {
      cache.setQueryData(['receipt', data.jobId], data)
      await navigate({ search: { job: data.jobId }, resetScroll: false })
      await cache.invalidateQueries({ queryKey: ['imports'] })
    },
  })
  return (
    <Imports
      filters={filters}
      queue={result(queue)}
      receipt={
        job && (submit.isIdle || submit.isSuccess) ? result(receipt) : undefined
      }
      submission={
        submit.isPending ? 'pending' : submit.isError ? 'failed' : 'idle'
      }
      onChange={(search) => {
        if (!submit.isPending) submit.reset()
        void navigate({ search, resetScroll: false })
      }}
      onSubmit={(input) => {
        submit.mutate(input)
      }}
    />
  )
}
