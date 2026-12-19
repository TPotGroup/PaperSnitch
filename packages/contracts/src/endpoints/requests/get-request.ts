import { z } from 'zod'
import { discussionId, replyId } from '../../discussion.ts'
import { requestFields, requestId, requestStatus } from '../../request.ts'
import { define } from '../../shared/endpoint.ts'

export const getRequest = define.get('/api/requests/:requestId', {
  params: z.strictObject({ requestId }),
  query: z.strictObject({}),
  response: z.strictObject({
    ...requestFields,
    status: requestStatus,
    discussionId: discussionId.nullable(),
    replyCount: z.int().nonnegative(),
    latestReplyId: replyId.nullable(),
  }),
})

export type ResearchRequest = z.infer<typeof getRequest.response>
