import type { getReactions } from '@papersnitch/contracts'
import { and, eq, inArray, sql } from 'drizzle-orm'
import type { Database } from '../../connection/database.ts'
import { discussions, replies } from '../../discussion.ts'
import { papers } from '../../paper.ts'
import { reactions } from '../../research.ts'

export async function selectReactions(
  db: Database,
  { kind, ids }: ReturnType<typeof getReactions.query.parse>,
) {
  const table = { paper: papers, discussion: discussions, reply: replies }[kind]
  const items = await db
    .select({
      id: table.id,
      likes: sql<number>`count(*) filter (where ${reactions.reaction}='like')::int`,
      dislikes: sql<number>`count(*) filter (where ${reactions.reaction}='dislike')::int`,
    })
    .from(table)
    .leftJoin(
      reactions,
      and(eq(reactions.kind, kind), eq(reactions.id, table.id)),
    )
    .where(inArray(table.id, ids))
    .groupBy(table.id)
    .orderBy(table.id)
  return { items }
}
