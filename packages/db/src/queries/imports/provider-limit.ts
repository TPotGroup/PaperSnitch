import { and, eq, gt, inArray, lte, sql } from 'drizzle-orm'
import type { Database } from '../../connection/database.ts'
import { providerLimits as limits } from '../../import.ts'

type Provider = 'pmc' | 'crossref' | 'europe-pmc'

export async function takeProviderSlot(
  db: Pick<Database, 'insert'>,
  provider: Provider,
) {
  const availableAt = sql`clock_timestamp() + interval '1 second'`
  const rows = await db
    .insert(limits)
    .values({ provider, availableAt })
    .onConflictDoUpdate({
      target: limits.provider,
      set: { availableAt },
      setWhere: lte(limits.availableAt, sql`clock_timestamp()`),
    })
    .returning({ provider: limits.provider })
  return rows.length > 0
}

export async function pauseProvider(
  db: Database,
  provider: Provider,
  seconds: number,
) {
  await db
    .update(limits)
    .set({
      availableAt: sql`greatest(${limits.availableAt}, clock_timestamp() + ${seconds} * interval '1 second')`,
    })
    .where(eq(limits.provider, provider))
}

export async function importsPaused(db: Database) {
  const rows = await db
    .select({ provider: limits.provider })
    .from(limits)
    .where(
      and(
        inArray(limits.provider, ['pmc', 'crossref']),
        gt(limits.availableAt, sql`clock_timestamp() + interval '1 second'`),
      ),
    )
    .limit(1)
  return rows.length > 0
}
