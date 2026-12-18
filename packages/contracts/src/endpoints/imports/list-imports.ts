import { z } from 'zod'
import { importState, jobId, reference } from '../../import.ts'
import { define } from '../../shared/endpoint.ts'
import { limit } from '../../shared/pagination.ts'

export const listImports = define.get('/api/imports', {
  query: z.strictObject({
    limit,
    cursor: jobId.optional(),
    state: importState.optional(),
  }),
  response: z.strictObject({
    imports: z.array(
      z.strictObject({ jobId, ref: reference, state: importState }),
    ),
    nextCursor: jobId.optional(),
  }),
})
