import { and, eq, gt, inArray, isNull, lte, or, sql } from 'drizzle-orm'
import type { Database } from '../../connection/database.ts'
import { importJobs as jobs } from '../../import.ts'

const limit = 3
const pending = inArray(jobs.state, ['queued', 'retry'])

export async function claimImport(db: Database) {
  return db.transaction(async (tx) => {
    const [job] = await tx
      .select({ id: jobs.id, ref: jobs.normalizedRef, attempts: jobs.attempts })
      .from(jobs)
      .where(
        and(
          pending,
          lte(jobs.nextRun, sql`now()`),
          or(isNull(jobs.leaseUntil), lte(jobs.leaseUntil, sql`now()`)),
        ),
      )
      .orderBy(sql`${jobs.channel} = 'schedule'`, jobs.nextRun, jobs.id)
      .limit(1)
      .for('update', { skipLocked: true })
    if (!job) return
    if (job.attempts >= limit) {
      await tx
        .update(jobs)
        .set({ state: 'held', reason: 'lease-expired', leaseUntil: null })
        .where(eq(jobs.id, job.id))
      return
    }
    job.attempts++
    await tx
      .update(jobs)
      .set({
        attempts: job.attempts,
        leaseUntil: sql`now() + interval '5 minutes'`,
        reason: null,
      })
      .where(eq(jobs.id, job.id))
    return job
  })
}

export type Claim = NonNullable<Awaited<ReturnType<typeof claimImport>>>

export function activeClaim(job: Claim) {
  return and(
    eq(jobs.id, job.id),
    eq(jobs.attempts, job.attempts),
    pending,
    gt(jobs.leaseUntil, sql`clock_timestamp()`),
  )
}

export async function retryImport(db: Database, job: Claim) {
  await db
    .update(jobs)
    .set({
      state: job.attempts >= limit ? 'held' : 'retry',
      reason: 'import-failed',
      nextRun: sql`now() + ${10 ** job.attempts} * interval '1 second'`,
      leaseUntil: null,
    })
    .where(activeClaim(job))
}
