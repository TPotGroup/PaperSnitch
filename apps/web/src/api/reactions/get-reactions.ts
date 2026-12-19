import { getReactions } from '@papersnitch/contracts'
import { readApi } from '../../read.ts'

type Query = ReturnType<typeof getReactions.query.parse>
export function fetchReactions({ kind, ids }: Query, signal: AbortSignal) {
  return readApi(getReactions, {}, { kind, ids }, signal)
}
