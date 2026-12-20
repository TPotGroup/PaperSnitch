import type { SignInProvider } from '@papersnitch/contracts'
import { credentialDigest } from '@papersnitch/core'
import { and, eq, gt, inArray, isNull, lte, sql } from 'drizzle-orm'
import type { Database } from '../../connection/database.ts'
import { operators, operatorSessions as sessions } from '../../identity.ts'

// A sign-in attempt has no operator. Only the provider callback can consume it.
export async function startSignIn(db: Database, digest: string) {
  await db.delete(sessions).where(lte(sessions.expiresAt, sql`now()`))
  await db
    .insert(sessions)
    .values({ digest, expiresAt: sql`now()+interval '10 minutes'` })
}

export async function consumeSignIn(db: Database, digest: string) {
  const result = await db
    .delete(sessions)
    .where(
      and(
        eq(sessions.digest, digest),
        isNull(sessions.operatorId),
        gt(sessions.expiresAt, sql`clock_timestamp()`),
      ),
    )
  return result.rowCount === 1
}

export async function openSession(
  db: Database,
  provider: SignInProvider,
  issuer: string,
  subject: string,
  digest: string,
  previous: string,
) {
  const subjectDigest = credentialDigest(
    JSON.stringify([provider, issuer, subject]),
  )
  await db.transaction(async (tx) => {
    const [owner] = await tx
      .insert(operators)
      .values({ provider, subjectDigest })
      .onConflictDoUpdate({
        target: operators.subjectDigest,
        set: { provider },
      })
      .returning({ id: operators.id })
    if (!owner) throw Error('Missing operator')
    if (previous) await tx.delete(sessions).where(eq(sessions.digest, previous))
    await tx.insert(sessions).values({
      digest,
      operatorId: owner.id,
      expiresAt: sql`now()+interval '8 hours'`,
    })
  })
}

export function activeSession(digest: string, providers: SignInProvider[]) {
  return and(
    eq(sessions.digest, digest),
    gt(sessions.expiresAt, sql`clock_timestamp()`),
    inArray(operators.provider, providers),
  )
}

export async function closeSession(db: Database, digest: string) {
  await db.delete(sessions).where(eq(sessions.digest, digest))
}
