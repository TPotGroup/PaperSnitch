import { listLinks } from '@papersnitch/contracts'
import { readApi } from '../../read.ts'

type Query = ReturnType<typeof listLinks.query.parse>
export function fetchLinks(
  paperId: string,
  direction: Query['direction'],
  cursor: Query['cursor'],
  view: Query['view'],
  signal: AbortSignal,
) {
  return readApi(listLinks, { paperId }, { direction, cursor, view }, signal)
}
