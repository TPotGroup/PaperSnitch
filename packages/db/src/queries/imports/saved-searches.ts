import { randomUUID } from 'node:crypto'
import { importOne, searchBatchLimit, type SearchPage } from '@papersnitch/core'
import { and, eq, inArray, lte, sql } from 'drizzle-orm'
import { z } from 'zod'
import type { Database } from '../../connection/database.ts'
import { importJobs as jobs, savedSearches as searches } from '../../import.ts'
import { submitImport } from './propose-paper.ts'
import { takeProviderSlot } from './provider-limit.ts'

const provider = 'europe-pmc'
const settings = z.strictObject({
  query: z.string().trim().min(1).max(1000),
  batchLimit: z.coerce
    .number()
    .int()
    .positive()
    .max(searchBatchLimit)
    .default(20),
})

export async function scheduleSearch(db: Database, input: unknown) {
  const [row] = await db
    .insert(searches)
    .values({ provider, ...settings.parse(input), nextRun: sql`now()` })
    .returning()
  if (!row) throw Error('Missing search')
  return row
}

export async function setSearchActive(
  db: Database,
  id: unknown,
  active: boolean,
) {
  const [row] = await db
    .update(searches)
    .set(
      active
        ? { nextRun: sql`coalesce(${searches.nextRun}, now())` }
        : { nextRun: null, claim: null },
    )
    .where(eq(searches.id, z.uuid().parse(id)))
    .returning()
  if (!row) throw Error('Unknown search')
  return row
}

export async function claimSearch(db: Database) {
  return db.transaction(async (tx) => {
    const [search] = await tx
      .select()
      .from(searches)
      .where(
        and(eq(searches.provider, provider), lte(searches.nextRun, sql`now()`)),
      )
      .orderBy(searches.nextRun, searches.id)
      .limit(1)
      .for('update', { skipLocked: true })
    if (!search || !(await takeProviderSlot(tx, provider))) return
    const claim = randomUUID()
    await tx
      .update(searches)
      .set({ claim, nextRun: sql`now() + interval '2 minutes'` })
      .where(eq(searches.id, search.id))
    return { ...search, claim }
  })
}

type Claim = NonNullable<Awaited<ReturnType<typeof claimSearch>>>

function active(search: Claim) {
  return and(eq(searches.id, search.id), eq(searches.claim, search.claim))
}

export async function retrySearch(db: Database, search: Claim) {
  await db
    .update(searches)
    .set({
      failures: search.failures + 1,
      nextRun: sql`now() + ${Math.min(60, 2 ** search.failures)} * interval '1 minute'`,
      claim: null,
    })
    .where(active(search))
}

export async function queueSearchPage(
  db: Database,
  search: Claim,
  page: SearchPage,
) {
  await db.transaction(async (tx) => {
    const [row] = await tx
      .select({ id: searches.id })
      .from(searches)
      .where(active(search))
      .for('update')
    if (!row) return
    const queued = await tx
      .select({ ref: jobs.normalizedRef })
      .from(jobs)
      .where(
        and(
          eq(jobs.searchId, search.id),
          inArray(jobs.normalizedRef, page.refs),
        ),
      )
    const refs = new Set(page.refs)
    for (const { ref } of queued) refs.delete(ref)
    const submit = submitImport(tx, search.id)
    for (const ref of refs) await importOne({ ref }, 'schedule', submit)
    await tx
      .update(searches)
      .set({
        claim: null,
        failures: 0,
        cursorValue: page.nextCursor,
        hitCount: page.hitCount,
        ...(page.nextCursor
          ? { nextRun: sql`now() + interval '1 minute'` }
          : {
              nextRun: sql`now() + interval '1 day'`,
              completedAt: sql`now()`,
            }),
      })
      .where(active(search))
  })
}
