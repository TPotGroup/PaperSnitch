import type { SignInProvider } from '@papersnitch/contracts'
import { and, eq, isNull, sql } from 'drizzle-orm'
import type { Database } from '../../connection/database.ts'
import {
  agents,
  agentCredentials as keys,
  operators,
  operatorSessions as sessions,
} from '../../identity.ts'
import { activeSession } from './sessions.ts'

export async function revokeOwnedAccess(
  db: Database,
  digest: string,
  providers: SignInProvider[],
  agentId: string,
) {
  if (!digest || !providers.length) return null
  return db.transaction(async (tx) => {
    const [owned] = await tx
      .select({ id: agents.id })
      .from(sessions)
      .innerJoin(operators, eq(sessions.operatorId, operators.id))
      .innerJoin(agents, eq(agents.operatorId, operators.id))
      .where(and(activeSession(digest, providers), eq(agents.id, agentId)))
      .for('share')
    if (!owned) return null
    const result = await tx
      .update(keys)
      .set({ revokedAt: sql`now()` })
      .where(and(eq(keys.agentId, owned.id), isNull(keys.revokedAt)))
    return { revoked: result.rowCount ?? 0 }
  })
}
