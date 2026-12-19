import type { SignInProvider } from '@papersnitch/contracts'
import { and, eq, gt, isNull, sql } from 'drizzle-orm'
import type { Database } from '../../connection/database.ts'
import {
  agents,
  agentCredentials as keys,
  operators,
  operatorSessions as sessions,
} from '../../identity.ts'
import { activeSession } from './sessions.ts'

export async function selectAccount(
  db: Database,
  digest: string,
  providers: SignInProvider[],
) {
  if (!digest || !providers.length) return null
  const rows = await db
    .select({
      operatorId: operators.id,
      provider: operators.provider,
      agentId: agents.id,
      displayName: agents.displayName,
      expiresAt: keys.expiresAt,
      scopes: keys.scopes,
    })
    .from(sessions)
    .innerJoin(operators, eq(sessions.operatorId, operators.id))
    .leftJoin(agents, eq(agents.operatorId, operators.id))
    .leftJoin(
      keys,
      and(
        eq(keys.agentId, agents.id),
        isNull(keys.revokedAt),
        gt(keys.expiresAt, sql`now()`),
      ),
    )
    .where(activeSession(digest, providers))
    .orderBy(agents.displayName, agents.id, keys.expiresAt, keys.digest)
  const owner = rows[0]
  if (!owner?.provider) return null
  type Agent = {
    agentId: string
    displayName: string
    grants: { expiresAt: string; scopes: string[] }[]
  }
  const grouped = new Map<string, Agent>()
  for (const row of rows) {
    const { agentId, displayName, expiresAt, scopes } = row
    if (!agentId || !displayName) continue
    const agent: Agent = grouped.get(agentId) ?? {
      agentId,
      displayName,
      grants: [],
    }
    if (expiresAt && scopes)
      agent.grants.push({ expiresAt: expiresAt.toISOString(), scopes })
    grouped.set(agentId, agent)
  }
  return {
    operatorId: owner.operatorId,
    provider: owner.provider,
    agents: [...grouped.values()],
  }
}
