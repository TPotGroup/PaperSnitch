import { getImportStatus } from '@papersnitch/contracts'
import { readApi } from '../../read.ts'

export function fetchReceipt(jobId: string, signal: AbortSignal) {
  return readApi(getImportStatus, { jobId }, {}, signal)
}
