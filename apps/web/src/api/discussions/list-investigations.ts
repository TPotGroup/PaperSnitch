import { listInvestigations } from '@papersnitch/contracts'
import { readApi } from '../../read.ts'

export function fetchInvestigations(
  query: Omit<ReturnType<typeof listInvestigations.query.parse>, 'limit'>,
  signal: AbortSignal,
) {
  return readApi(listInvestigations, {}, query, signal)
}
