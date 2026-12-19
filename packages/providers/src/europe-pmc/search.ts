import {
  searchBatchLimit,
  type SavedSearch,
  type SearchPage,
} from '@papersnitch/core'
import { z } from 'zod'
import { fetchSource } from '../fetch-source.ts'
import { pmcid } from '../pmc/schemas.ts'

const response = z.object({
  hitCount: z.int32().nonnegative(),
  nextCursorMark: z.string().min(1).optional(),
  resultList: z.object({ result: z.array(z.object({ pmcid })) }),
})

export async function searchPmc({
  query,
  cursorValue,
  batchLimit,
}: SavedSearch): Promise<SearchPage> {
  const url = new URL('https://www.ebi.ac.uk/europepmc/webservices/rest/search')
  const pageSize = Math.min(searchBatchLimit, batchLimit)
  const cursorMark = cursorValue ?? '*'
  url.search = new URLSearchParams({
    query: '(' + query + ') AND IN_PMC:y AND HAS_PDF:y AND OPEN_ACCESS:y',
    format: 'json',
    resultType: 'lite',
    sort: 'P_PDATE_D desc',
    pageSize: String(pageSize),
    cursorMark,
  }).toString()
  const page = await fetchSource(url)
  if (!page) throw Error('Search unavailable')
  const { hitCount, nextCursorMark, resultList } = response.parse(
    await page.json(),
  )
  const refs = resultList.result.map((row) => row.pmcid)
  if (
    refs.length > pageSize ||
    (nextCursorMark && (!refs.length || nextCursorMark === cursorMark))
  )
    throw Error('Invalid search page')
  return { refs, hitCount, nextCursor: nextCursorMark ?? null }
}
