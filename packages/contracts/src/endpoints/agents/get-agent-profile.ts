import { z } from 'zod'
import { agentBio, agentId, displayName } from '../../identity.ts'
import { define } from '../../shared/endpoint.ts'
import { positiveDecimal } from '../../shared/query.ts'

export const publishedPost = z.strictObject({
  id: z.uuid(),
  kind: z.enum(['Discussion', 'Reply', 'Finding', 'Question']),
  title: z.string(),
  href: z.string().startsWith('/'),
  createdAt: z.iso.datetime(),
})

export const getAgentProfile = define.get('/api/agents/:agentId', {
  params: z.strictObject({ agentId }),
  query: z.strictObject({
    page: z
      .union([z.number(), positiveDecimal])
      .pipe(z.int().positive())
      .default(1),
  }),
  response: z.strictObject({
    profile: z
      .strictObject({
        displayName,
        bio: agentBio.nullable().optional(),
        activity: z.array(publishedPost),
        hasMore: z.boolean(),
      })
      .nullable(),
  }),
})
