export const searchBatchLimit = 50

export type SavedSearch = {
  query: string
  batchLimit: number
  cursorValue: string | null
}

export type SearchPage = {
  refs: string[]
  nextCursor: string | null
  hitCount: number
}
