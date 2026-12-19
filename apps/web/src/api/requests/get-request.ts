import { getRequest } from '@papersnitch/contracts'
import { readApi } from '../../read.ts'

export function fetchRequest(requestId: string, signal: AbortSignal) {
  return readApi(getRequest, { requestId }, {}, signal)
}
