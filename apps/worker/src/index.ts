import type { ImportReceipt } from '@papersnitch/contracts'

export type RunImport = (jobId: string) => Promise<ImportReceipt>
