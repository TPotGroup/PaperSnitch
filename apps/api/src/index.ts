import type { ImportReceipt } from '@papersnitch/contracts'
import type { ImportRequest } from '@papersnitch/core'

export type SubmitImport = (request: ImportRequest) => Promise<ImportReceipt>
