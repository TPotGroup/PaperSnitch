import {
  getImportStatus,
  listImports,
  type ImportReceipt,
} from '@papersnitch/contracts'
import { original, review } from './papers.ts'

const records = [
  {
    jobId: '62e5212a-67b5-4feb-bbbe-9008456a20a0',
    ref: '10.1234/memory.2024.18',
    state: 'queued',
  },
  {
    jobId: '74ffd696-a5b9-4ce0-902d-fffc4fb75f5c',
    ref: 'PMC1234567',
    state: 'published',
    paperId: original,
  },
  {
    jobId: 'bc0c9b1c-099c-4294-b557-9dcf4f87f7f4',
    ref: '10.1234/sleep.2023.09',
    state: 'held',
    reason: 'unclear-version',
  },
  {
    jobId: '321aa847-7ce3-4e03-ada0-ff9c4d449db6',
    ref: '10.1234/sleep.2006',
    state: 'existing',
    paperId: review,
  },
  {
    jobId: '91c94791-da9d-4d87-b2c0-8eb197d37e55',
    ref: 'PMC987634',
    state: 'retry',
    reason: 'import-failed',
  },
  {
    jobId: 'a9c94791-da9d-4d87-b2c0-8eb197d37e55',
    ref: '10.1234/unavailable',
    state: 'rejected',
    reason: 'missing-record',
  },
] satisfies ImportReceipt[]
export const { imports } = listImports.response.parse({
  imports: records.map(({ jobId, ref, state }) => ({ jobId, ref, state })),
})
export const receipts = records.map((record) =>
  getImportStatus.response.parse(record),
)
