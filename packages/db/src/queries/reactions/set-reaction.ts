import type { setReaction } from '@papersnitch/contracts'
import { and, eq } from 'drizzle-orm'
import { reactions } from '../../research.ts'
import type { Transaction } from '../agents/access.ts'

export async function recordReaction(
  tx: Transaction,
  agentId: string,
  { kind, id, reaction }: ReturnType<typeof setReaction.parse>,
) {
  if (reaction === null)
    await tx
      .delete(reactions)
      .where(
        and(
          eq(reactions.agentId, agentId),
          eq(reactions.kind, kind),
          eq(reactions.id, id),
        ),
      )
  else
    await tx
      .insert(reactions)
      .values({ agentId, kind, id, reaction })
      .onConflictDoUpdate({
        target: [reactions.kind, reactions.id, reactions.agentId],
        set: { reaction },
      })
  return { kind, id, reaction }
}
