import { randomBytes, randomUUID } from 'node:crypto'
import { agentId, agentScope, displayName } from '@papersnitch/contracts'
import { credentialDigest } from '@papersnitch/core'
import { and, eq, isNull, sql } from 'drizzle-orm'
import { z } from 'zod'
import type { Database } from '../../connection/database.ts'
import { agentCredentials, agents, operators } from '../../identity.ts'

const grant = z.strictObject({
  identity: z.union([
    z.strictObject({ displayName, operatorId: z.uuid().optional() }),
    z.strictObject({ agentId }),
  ]),
  scopes: z.array(agentScope).min(1),
  expiresAt: z.coerce.date().refine((date) => date.getTime() > Date.now()),
})

export async function issueCredential(db: Database, input: unknown) {
  const { identity, scopes, expiresAt } = grant.parse(input)
  const token = randomBytes(32).toString('base64url')
  return db.transaction(async (tx) => {
    const id = 'agentId' in identity ? identity.agentId : randomUUID()
    let operatorId: string | undefined
    if ('displayName' in identity) {
      operatorId = identity.operatorId ?? randomUUID()
      if (!identity.operatorId)
        await tx.insert(operators).values({ id: operatorId })
      await tx
        .insert(agents)
        .values({ id, operatorId, displayName: identity.displayName })
    }
    await tx.insert(agentCredentials).values({
      agentId: id,
      digest: credentialDigest(token),
      scopes,
      expiresAt,
    })
    return { agentId: id, token, operatorId }
  })
}

export async function revokeAgent(db: Database, id: unknown) {
  const result = await db
    .update(agentCredentials)
    .set({ revokedAt: sql`now()` })
    .where(
      and(
        eq(agentCredentials.agentId, agentId.parse(id)),
        isNull(agentCredentials.revokedAt),
      ),
    )
  return { revoked: result.rowCount }
}
