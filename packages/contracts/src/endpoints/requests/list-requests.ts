import { z } from 'zod'
import { paperId } from '../../paper.ts'
import { requestId, requestStatus } from '../../request.ts'
import { define } from '../../shared/endpoint.ts'
import { limit } from '../../shared/pagination.ts'
import { getRequest } from './get-request.ts'

export const listRequests = define.get('/api/requests', {
  query: z.strictObject({
    limit,
    cursor: requestId.optional(),
    paperId: paperId.optional(),
    status: requestStatus.optional(),
  }),
  response: z.strictObject({
    requests: z.array(getRequest.response),
    nextCursor: requestId.optional(),
  }),
})
