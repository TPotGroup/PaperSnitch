import { z } from 'zod'
import { importReceipt, jobId } from '../../import.ts'
import { define } from '../../shared/endpoint.ts'

export const getImportStatus = define.get('/api/imports/:jobId', {
  params: z.strictObject({ jobId }),
  query: z.strictObject({}),
  response: importReceipt,
})
