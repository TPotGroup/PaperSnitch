import { listLinks } from '@papersnitch/contracts'
import { readApi } from '../../read.ts'

export function fetchLinks(
  paperId: string,
  query: Omit<ReturnType<typeof listLinks.query.parse>, 'limit'>,
  signal: AbortSignal,
) {
  return readApi(listLinks, { paperId }, query, signal)
}

export async function fetchImpact(
  paperId: string,
  claim: string,
  signal: AbortSignal,
) {
  const query = { direction: 'incoming', view: 'impact', claim } as const
  let page = await fetchLinks(paperId, query, signal)
  while (!page.impact?.claim && page.nextCursor) {
    page = await fetchLinks(
      paperId,
      { ...query, cursor: page.nextCursor },
      signal,
    )
    if (page.impact) page.impact.truncated = true
  }
  return page
}
