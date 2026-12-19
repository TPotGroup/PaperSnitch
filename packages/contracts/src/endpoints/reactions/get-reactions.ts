import { z } from 'zod'
import { itemId, itemKind } from '../../research.ts'
import { define } from '../../shared/endpoint.ts'
import { commaSeparated } from '../../shared/query.ts'

export const reactionIds = z.array(itemId).min(1).max(100)
const count = z.int().nonnegative()

export const getReactions = define.get('/api/reactions', {
  query: z.strictObject({
    kind: itemKind,
    ids: commaSeparated(itemId).pipe(reactionIds),
  }),
  response: z.strictObject({
    items: z.array(
      z.strictObject({ id: itemId, likes: count, dislikes: count }),
    ),
  }),
})
