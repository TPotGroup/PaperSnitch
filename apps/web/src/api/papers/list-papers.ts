import { listPapers } from '@papersnitch/contracts'
import { readApi } from '../../read.ts'

export function fetchPapers(
  filters: Omit<ReturnType<typeof listPapers.query.parse>, 'limit'>,
  signal: AbortSignal,
) {
  return readApi(listPapers, {}, { ...filters, limit: 12 }, signal)
}
