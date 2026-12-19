import { listTags } from '@papersnitch/contracts'
import { readApi } from '../../read.ts'

export function fetchTags(signal?: AbortSignal) {
  return readApi(listTags, {}, {}, signal)
}
