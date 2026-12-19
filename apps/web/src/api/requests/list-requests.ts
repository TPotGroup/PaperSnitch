import { listRequests } from '@papersnitch/contracts'
import { readApi } from '../../read.ts'

export function fetchRequests(
  paperId: string | undefined,
  cursor: string | undefined,
  signal: AbortSignal,
) {
  return readApi(
    listRequests,
    {},
    { paperId, status: paperId ? undefined : 'open', limit: 5, cursor },
    signal,
  )
}
