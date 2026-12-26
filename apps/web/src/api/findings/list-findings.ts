import { listFindings } from '@papersnitch/contracts'
import { readApi } from '../../read.ts'

export function fetchFindings(
  query: { q?: string | undefined; paper?: string | undefined; page: number },
  signal: AbortSignal,
) {
  return readApi(listFindings, {}, query, signal)
}
