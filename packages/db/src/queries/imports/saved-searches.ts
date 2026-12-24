import { randomUUID } from 'node:crypto'
import { importOne, searchBatchLimit, type SearchPage } from '@papersnitch/core'
import { and, eq, inArray, lte, notInArray, sql } from 'drizzle-orm'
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

// Stable keys preserve cursor, retry and manual pause state across restarts.
const archiveId = '4d0c7a52-9b1e-4f63-8a27-6e5f1c3b9d80'
const recentId = 'b83f6e14-2c7d-4a95-9e08-71d4a6f25c3b'
// Earlier topics. Keep the rows because their import receipts refer to them.
const retiredIds = [
  '076e20ac-a547-4822-acc8-45486db20b5f',
  'c39c9781-5388-4715-aacd-b1869eb7727c',
]
const managedIds = [archiveId, recentId, ...retiredIds]
const backlogLimit = 200
const topics =
  '(TITLE_ABS:"patients" OR TITLE_ABS:"clinical trial" OR TITLE_ABS:"randomized controlled trial" OR TITLE_ABS:"randomised controlled trial") AND (PUB_TYPE:"research-article" OR PUB_TYPE:"review-article") AND LICENSE:"CC BY"'

export async function provisionSearches(db: Database) {
  await db
    .update(searches)
    .set({ nextRun: null, claim: null })
    .where(inArray(searches.id, retiredIds))
  await db
    .insert(searches)
    .values(
      [
        { id: archiveId, query: topics },
        {
          id: recentId,
          query: topics + ' AND CREATION_DATE:[NOW-7DAYS TO NOW]',
        },
      ].map((search) => ({
        ...search,
        provider,
        batchLimit: 20,
        nextRun: sql`now()`,
      })),
    )
    .onConflictDoNothing({ target: searches.id })
}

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

export async function claimSearch(db: Database, provision = false) {
  return db.transaction(async (tx) => {
    const [search] = await tx
      .select()
      .from(searches)
      .where(
        and(
          eq(searches.provider, provider),
          lte(searches.nextRun, sql`now()`),
          provision ? undefined : notInArray(searches.id, managedIds),
        ),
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
    const managed = managedIds.includes(search.id)
    if (managed) {
      // Serialize both feeds so overlapping pages share one receipt and one cap.
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended('managed-searches', 1))`,
      )
      // Match web and MCP proposal locks before checking for existing jobs.
      await tx.execute(sql`
        select pg_advisory_xact_lock(hashtextextended('pmcid:' || ref, 1))
        from unnest(${sql.param(page.refs)}::text[]) as refs(ref)
        order by ref
      `)
      const pending = await tx
        .select({ id: jobs.id })
        .from(jobs)
        .where(inArray(jobs.state, ['queued', 'retry']))
        .limit(backlogLimit)
      if (pending.length + page.refs.length > backlogLimit) {
        await tx
          .update(searches)
          .set({ claim: null, nextRun: sql`now() + interval '15 minutes'` })
          .where(active(search))
        return
      }
    }
    const queued = await tx
      .select({ ref: jobs.normalizedRef })
      .from(jobs)
      .where(
        and(
          managed ? undefined : eq(jobs.searchId, search.id),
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
          ? {
              nextRun: managed
                ? sql`now() + interval '1 hour'`
                : sql`now() + interval '1 minute'`,
            }
          : {
              nextRun: sql`now() + interval '1 day'`,
              completedAt: sql`now()`,
            }),
      })
      .where(active(search))
  })
}
