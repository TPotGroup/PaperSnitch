import { getPaper } from '@papersnitch/contracts'
import { readApi } from '../../read.ts'

export function fetchPaper(
  paperId: string,
  versionId: string | undefined,
  signal: AbortSignal,
) {
  return readApi(getPaper, { paperId }, { versionId, pages: 'all' }, signal)
}

export async function fetchTitle(paperId: string, signal: AbortSignal) {
  const result = await readApi(getPaper, { paperId }, {}, signal)
  return result.title
}
