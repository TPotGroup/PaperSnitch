import { encodeTagIds, listPapers } from '@papersnitch/contracts'
import { readApi } from '../../read.ts'

export function fetchPapers(
  filters: Omit<ReturnType<typeof listPapers.query.parse>, 'limit'>,
  signal: AbortSignal,
  limit = 12,
) {
  const tagIds = filters.tagIds && encodeTagIds(filters.tagIds)
  const categoryId = filters.categoryId && encodeTagIds([filters.categoryId])
  return readApi(
    listPapers,
    {},
    { ...filters, categoryId, tagIds, limit },
    signal,
  )
}
