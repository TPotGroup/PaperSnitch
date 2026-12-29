import { z } from 'zod'
import { jobId } from '../../import.ts'
import { requestId } from '../../request.ts'
import { define } from '../../shared/endpoint.ts'

export const trackedRequest = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('import'), id: jobId }),
  z.strictObject({
    kind: z.literal('question'),
    id: requestId,
    seen: z.uuid().nullable(),
  }),
])
const response = z.strictObject({
  items: z.array(trackedRequest).max(500).nullable(),
})
export const listTrackedRequests = define.get('/api/account/tracked-requests', {
  query: z.strictObject({}),
  response,
})
export const updateTrackedRequests = define.post(
  '/api/account/tracked-requests',
  {
    body: z.discriminatedUnion('action', [
      z.strictObject({ action: z.literal('follow'), item: trackedRequest }),
      z.strictObject({ action: z.literal('unfollow'), id: z.uuid() }),
      z.strictObject({
        action: z.literal('read'),
        id: requestId,
        seen: z.uuid(),
      }),
      z.strictObject({
        action: z.literal('merge'),
        items: z.array(trackedRequest).max(500),
      }),
    ]),
    response,
  },
)
export type TrackedRequest = z.infer<typeof trackedRequest>
