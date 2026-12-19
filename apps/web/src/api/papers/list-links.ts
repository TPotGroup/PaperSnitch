import { listLinks } from '@papersnitch/contracts'
import { readApi } from '../../read.ts'

export function fetchLinks(
  paperId: string,
  query: Omit<ReturnType<typeof listLinks.query.parse>, 'limit'>,
  signal: AbortSignal,
) {
  return readApi(listLinks, { paperId }, query, signal)
}
