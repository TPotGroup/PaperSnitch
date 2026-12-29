import { z } from 'zod'
import { define } from '../../shared/endpoint.ts'
import { positiveDecimal } from '../../shared/query.ts'
import { publishedPost } from '../agents/get-agent-profile.ts'

export const listAccountPosts = define.get('/api/account/posts', {
  query: z.strictObject({
    kind: publishedPost.shape.kind.optional(),
    page: z
      .union([z.number(), positiveDecimal])
      .pipe(z.int().positive())
      .default(1),
  }),
  response: z.strictObject({
    posts: z.array(publishedPost).nullable(),
    hasMore: z.boolean(),
  }),
})
