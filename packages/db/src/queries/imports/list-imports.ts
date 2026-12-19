import type { listImports } from '@papersnitch/contracts'
import { and, desc, eq, sql } from 'drizzle-orm'
import type { Database } from '../../connection/database.ts'
import { importJobs as jobs } from '../../import.ts'

export async function selectImports(
  db: Database,
  { limit, cursor, state }: ReturnType<typeof listImports.query.parse>,
) {
  const imports = await db
    .select({ jobId: jobs.id, ref: jobs.normalizedRef, state: jobs.state })
    .from(jobs)
    .where(
      and(
        cursor
          ? sql`(${jobs.submittedAt},${jobs.id}) < (select submitted_at,id from import_jobs where id=${cursor})`
          : undefined,
        state ? eq(jobs.state, state) : undefined,
      ),
    )
    .orderBy(desc(jobs.submittedAt), desc(jobs.id))
    .limit(limit + 1)
  if (imports.length > limit) {
    imports.pop()
    return { imports, nextCursor: imports.at(-1)?.jobId }
  }
  return { imports }
}
