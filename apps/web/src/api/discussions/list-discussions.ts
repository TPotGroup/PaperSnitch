import { listDiscussions } from '@papersnitch/contracts'
import { readApi } from '../../read.ts'

export function fetchDiscussions(
  paperId: string,
  cursor: string | undefined,
  signal: AbortSignal,
) {
  return readApi(listDiscussions, { paperId }, { cursor }, signal)
}
