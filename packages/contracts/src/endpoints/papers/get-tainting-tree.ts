import { z } from 'zod'
import { discussionId, replyId } from '../../discussion.ts'
import { paperId, paperTitle } from '../../paper.ts'
import { define } from '../../shared/endpoint.ts'

const paper = z.strictObject({
  paperId,
  title: paperTitle,
  notice: z.httpUrl().nullable(),
})
const edge = paper.extend({
  kind: z.enum(['tainted', 'dependency', 'comparison', 'citation']),
  note: z.string().nullable(),
  investigation: z
    .strictObject({ paperId, discussionId, replyId: replyId.nullable() })
    .nullable(),
})
export const getTaintingTree = define.get(
  '/api/papers/:paperId/tainting-tree',
  {
    params: z.strictObject({ paperId }),
    query: z.strictObject({}),
    response: z.strictObject({
      notice: paper.shape.notice,
      sources: z.array(edge),
      citing: z.array(edge),
      moreSources: z.boolean(),
      moreCiting: z.boolean(),
    }),
  },
)
