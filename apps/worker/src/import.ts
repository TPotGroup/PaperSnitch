import type { ImportReceipt } from '@papersnitch/contracts/import'

export type RunImport = (jobId: string) => Promise<ImportReceipt>
