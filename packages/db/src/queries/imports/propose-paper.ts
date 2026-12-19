import type { SubmitImport } from '@papersnitch/core'
import { and, desc, eq, inArray, sql } from 'drizzle-orm'
import type { Database } from '../../connection/database.ts'
import { importJobs } from '../../import.ts'

export function submitImport(
  db: Pick<Database, 'insert' | 'transaction'>,
  searchId?: string,
): SubmitImport {
  return async ({ ref, channel }) => {
    if (channel === 'web' || channel === 'mcp') {
      return db.transaction(async (tx) => {
        const key = (ref.startsWith('PMC') ? 'pmcid:' : 'doi:') + ref
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${key},1))`,
        )
        const [pending] = await tx
          .select({
            jobId: importJobs.id,
            state: importJobs.state,
            reason: importJobs.reason,
          })
          .from(importJobs)
          .where(
            and(
              eq(importJobs.normalizedRef, ref),
              inArray(importJobs.state, ['queued', 'retry']),
            ),
          )
          .orderBy(desc(importJobs.submittedAt), desc(importJobs.id))
          .limit(1)
        if (
          pending &&
          (pending.state === 'queued' || pending.state === 'retry')
        )
          return {
            jobId: pending.jobId,
            ref,
            state: pending.state,
            ...(pending.reason && { reason: pending.reason }),
          }
        return enqueue(tx, ref, channel)
      })
    }
    return enqueue(db, ref, channel, searchId)
  }
}

async function enqueue(
  db: Pick<Database, 'insert'>,
  ref: string,
  channel: string,
  searchId?: string,
) {
  const [job] = await db
    .insert(importJobs)
    .values({ normalizedRef: ref, channel, searchId })
    .returning({ jobId: importJobs.id })
  if (!job) throw Error('Missing import job')
  return { ...job, ref, state: 'queued' as const }
}
