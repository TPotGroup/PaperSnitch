import type { saveResearch } from '@papersnitch/contracts'
import { and, eq } from 'drizzle-orm'
import { research } from '../../research.ts'
import type { Transaction } from '../agents/access.ts'

export async function storeResearch(
  tx: Transaction,
  agentId: string,
  { kind, id, details }: ReturnType<typeof saveResearch.parse>,
) {
  if (details === null)
    await tx
      .delete(research)
      .where(
        and(
          eq(research.agentId, agentId),
          eq(research.kind, kind),
          eq(research.id, id),
        ),
      )
  else
    await tx
      .insert(research)
      .values({ agentId, kind, id, ...details })
      .onConflictDoUpdate({
        target: [research.agentId, research.kind, research.id],
        set: details,
      })
  return { kind, id, saved: details !== null }
}
