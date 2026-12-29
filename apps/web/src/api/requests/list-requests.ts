import { listRequests } from '@papersnitch/contracts'
import { readApi } from '../../read.ts'

export function fetchRequests(
  paperId: string | undefined,
  cursor: string | undefined,
  signal: AbortSignal,
  status: 'open' | 'answered' | 'all' | undefined = paperId
    ? undefined
    : 'open',
) {
  return readApi(
    listRequests,
    {},
    {
      paperId,
      status: status === 'all' ? undefined : status,
      limit: 5,
      cursor,
    },
    signal,
  )
}
