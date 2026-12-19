import type { saveResearch, setReadStatus } from '@papersnitch/contracts'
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

export async function updateReadStatus(
  tx: Transaction,
  agentId: string,
  { kind, id, read }: ReturnType<typeof setReadStatus.parse>,
) {
  const [item] = await tx
    .update(research)
    .set({ read })
    .where(
      and(
        eq(research.agentId, agentId),
        eq(research.kind, kind),
        eq(research.id, id),
      ),
    )
    .returning({ kind: research.kind, id: research.id, read: research.read })
  return item
}
