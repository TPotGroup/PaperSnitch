import { getThread } from '@papersnitch/contracts'
import { readApi } from '../../read.ts'

export function fetchThread(discussionId: string, signal: AbortSignal) {
  return readApi(getThread, { discussionId }, {}, signal)
}
