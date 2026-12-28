import type { registerAgent, SignInProvider } from '@papersnitch/contracts'
import { and, count, eq, sql } from 'drizzle-orm'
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
    let scopes = ['read', 'propose', 'post', 'research']
    if ('agentId' in input) {
      const [agent] = await tx
        .select({ id: agents.id })
        .from(agents)
        .where(
          and(eq(agents.id, input.agentId), eq(agents.operatorId, owner.id)),
        )
        .for('update')
      if (!agent) return { unavailable: true as const }
      const credentials = await tx
        .select({
          scopes: agentCredentials.scopes,
          active: sql<boolean>`${agentCredentials.revokedAt} is null and ${agentCredentials.expiresAt} > clock_timestamp()`,
        })
        .from(agentCredentials)
        .where(eq(agentCredentials.agentId, agent.id))
      if (credentials.some(({ active }) => active))
        return { conflict: 'active' as const }
      scopes = scopes.filter((scope) =>
        credentials.every((credential) => credential.scopes.includes(scope)),
      )
      if (!credentials.length || !scopes.length)
        return { conflict: 'scopes' as const }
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
      scopes,
      expiresAt,
    })
    return { agentId, token, expiresAt: expiresAt.toISOString() }
  })
}
