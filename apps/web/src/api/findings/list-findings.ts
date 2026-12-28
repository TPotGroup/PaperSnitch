import { listFindings } from '@papersnitch/contracts'
import { readApi } from '../../read.ts'

export function fetchFindings(
  query: Omit<ReturnType<typeof listFindings.query.parse>, 'page' | 'limit'> & {
    page: number
    limit?: number
  },
  signal: AbortSignal,
) {
  return readApi(listFindings, {}, query, signal)
}
