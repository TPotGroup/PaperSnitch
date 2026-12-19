import { listImports } from '@papersnitch/contracts'
import { readApi } from '../../read.ts'

export function fetchQueue(
  filters: Omit<ReturnType<typeof listImports.query.parse>, 'limit'>,
  signal: AbortSignal,
) {
  return readApi(listImports, {}, { ...filters, limit: 12 }, signal)
}
