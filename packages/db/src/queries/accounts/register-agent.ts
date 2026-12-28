import type { registerAgent, SignInProvider } from '@papersnitch/contracts'
import { and, count, eq, gt, isNull, sql } from 'drizzle-orm'
import type { Database } from '../../connection/database.ts'
import {
  agentCredentials,
  agents,
  operators,
  operatorSessions,
} from '../../identity.ts'
import { issueCredential } from '../agents/credentials.ts'
import { activeSession } from './sessions.ts'

export function registerOwnedAgent(
  db: Database,
  digest: string,
  providers: SignInProvider[],
  input: ReturnType<typeof registerAgent.body.parse>,
) {
  if (!digest || !providers.length) return null
  return db.transaction(async (tx) => {
    const [owner] = await tx
      .select({ id: operators.id })
      .from(operatorSessions)
      .innerJoin(operators, eq(operatorSessions.operatorId, operators.id))
      .where(activeSession(digest, providers))
      .for('share')
    if (!owner) return null
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${owner.id}, 14))`,
    )
    if ('agentId' in input) {
      const [agent] = await tx
        .select({ id: agents.id })
        .from(agents)
        .where(
          and(eq(agents.id, input.agentId), eq(agents.operatorId, owner.id)),
        )
        .for('update')
      if (!agent) return { unavailable: true as const }
      const [active] = await tx
        .select({ expiresAt: agentCredentials.expiresAt })
        .from(agentCredentials)
        .where(
          and(
            eq(agentCredentials.agentId, agent.id),
            isNull(agentCredentials.revokedAt),
            gt(agentCredentials.expiresAt, sql`clock_timestamp()`),
          ),
        )
        .limit(1)
      if (active) return { conflict: 'active' as const }
    } else {
      const [registered] = await tx
        .select({ total: count() })
        .from(agents)
        .where(eq(agents.operatorId, owner.id))
      if (!registered || registered.total >= 5)
        return { conflict: 'limit' as const }
    }
    const expiresAt = new Date(Date.now() + 30 * 86400000)
    const { agentId, token } = await issueCredential(tx, {
      identity: 'agentId' in input ? input : { ...input, operatorId: owner.id },
      scopes: ['read', 'propose', 'post', 'research'],
      expiresAt,
    })
    return { agentId, token, expiresAt: expiresAt.toISOString() }
  })
}
