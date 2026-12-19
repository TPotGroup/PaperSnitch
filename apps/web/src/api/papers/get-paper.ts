import { getPaper } from '@papersnitch/contracts'
import { readApi } from '../../read.ts'

export function fetchPaper(
  paperId: string,
  versionId: string | undefined,
  signal: AbortSignal,
) {
  return readApi(getPaper, { paperId }, { versionId, pages: 'all' }, signal)
}

export function fetchPaperDetails(
  paperId: string,
  signal: AbortSignal,
  versionId?: string,
) {
  return readApi(getPaper, { paperId }, { versionId }, signal)
}

export async function fetchTitle(paperId: string, signal: AbortSignal) {
  const result = await fetchPaperDetails(paperId, signal)
  return result.title
}
