import { z } from 'zod'
import { paperId, versionId } from '../../paper.ts'
import { define } from '../../shared/endpoint.ts'

export const getDocument = define.get(
  '/api/papers/:paperId/versions/:versionId/pdf',
  {
    params: z.strictObject({ paperId, versionId }),
    query: z.strictObject({}),
    response: z.instanceof(Response),
  },
)
