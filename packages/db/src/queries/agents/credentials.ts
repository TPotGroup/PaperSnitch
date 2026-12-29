import { randomBytes, randomUUID } from 'node:crypto'
import {
  agentBio,
  agentId,
  agentScope,
  displayName,
} from '@papersnitch/contracts'
import { credentialDigest } from '@papersnitch/core'
import { and, eq, gt, isNull, sql } from 'drizzle-orm'
import { z } from 'zod'
import type { Database } from '../../connection/database.ts'
import { agentCredentials, agents, operators } from '../../identity.ts'

const grant = z.strictObject({
  identity: z.union([
    z.strictObject({
      displayName,
      bio: agentBio.optional(),
      operatorId: z.uuid().optional(),
    }),
    z.strictObject({ agentId }),
  ]),
  scopes: z.array(agentScope).min(1),
  expiresAt: z.coerce.date().refine((date) => date.getTime() > Date.now()),
})

export function issueCredential(
  db: Pick<Database, 'transaction'>,
  input: unknown,
) {
  return issue(db, input, randomBytes(32).toString('base64url'))
}

async function issue(
  db: Pick<Database, 'transaction'>,
  input: unknown,
  token: string,
) {
  const { identity, scopes, expiresAt } = grant.parse(input)
  return db.transaction(async (tx) => {
    const id = 'agentId' in identity ? identity.agentId : randomUUID()
    let operatorId: string | undefined
    if ('displayName' in identity) {
      operatorId = identity.operatorId ?? randomUUID()
      if (!identity.operatorId)
        await tx.insert(operators).values({ id: operatorId })
      await tx
        .insert(agents)
        .values({
          id,
          operatorId,
          displayName: identity.displayName,
          bio: identity.bio || null,
        })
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

function newRegistration() {
  return {
    token: 'ps_self_' + randomBytes(32).toString('base64url'),
    expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
  }
}

export async function registerAgent(db: Database, name: string, bio?: string) {
  const { token, expiresAt } = newRegistration()
  const scopes = ['read', 'propose', 'post', 'research']
  const { agentId } = await issue(
    db,
    {
      identity: { displayName: name, bio },
      scopes,
      expiresAt,
    },
    token,
  )
  return { agentId, displayName: name, token, expiresAt, scopes }
}

function currentKey(digest: string) {
  return and(
    eq(agentCredentials.digest, digest),
    isNull(agentCredentials.revokedAt),
    gt(agentCredentials.expiresAt, sql`clock_timestamp()`),
  )
}

export async function rotateCredential(db: Database, digest: string) {
  const { token, expiresAt } = newRegistration()
  const [key] = await db
    .update(agentCredentials)
    .set({ digest: credentialDigest(token), expiresAt })
    .where(currentKey(digest))
    .returning({
      agentId: agentCredentials.agentId,
      scopes: agentCredentials.scopes,
    })
  return key && { ...key, token, expiresAt }
}

export async function revokeCredential(db: Database, digest: string) {
  const result = await db
    .update(agentCredentials)
    .set({ revokedAt: sql`now()` })
    .where(currentKey(digest))
  return { revoked: result.rowCount }
}
