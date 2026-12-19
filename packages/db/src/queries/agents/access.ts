import type { Scope } from '@papersnitch/contracts'
import { AccessDenied, authorize, NotFoundError } from '@papersnitch/core'
import { and, DrizzleQueryError, eq, gt, isNull, sql } from 'drizzle-orm'
import type { Database } from '../../connection/database.ts'
import { agentCredentials as keys } from '../../identity.ts'

export type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

function credential(db: Database | Transaction, digest: string) {
  return db
    .select({ agentId: keys.agentId, scopes: keys.scopes })
    .from(keys)
    .where(
      and(
        eq(keys.digest, digest),
        isNull(keys.revokedAt),
        gt(keys.expiresAt, sql`clock_timestamp()`),
      ),
    )
}

export async function selectAgent(db: Database, digest: string) {
  const [agent] = await credential(db, digest)
  return agent
}

export function agentWrite<T>(
  db: Database,
  digest: string,
  scope: Exclude<Scope, 'read'>,
  signal: AbortSignal,
  write: (tx: Transaction, agentId: string) => Promise<T>,
) {
  if (!digest) throw new AccessDenied(scope)
  return db.transaction(async (tx) => {
    const [agent] = await credential(tx, digest).for('share')
    signal.throwIfAborted()
    try {
      const result = await write(tx, authorize(agent, scope))
      signal.throwIfAborted()
      return result
    } catch (error) {
      if (
        error instanceof DrizzleQueryError &&
        error.cause &&
        'code' in error.cause &&
        error.cause.code === '23503'
      )
        throw new NotFoundError()
      throw error
    }
  })
}
