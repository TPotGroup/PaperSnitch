import type { listImports } from '@papersnitch/contracts'
import { and, eq, gt } from 'drizzle-orm'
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
        cursor ? gt(jobs.id, cursor) : undefined,
        state ? eq(jobs.state, state) : undefined,
      ),
    )
    .orderBy(jobs.id)
    .limit(limit + 1)
  if (imports.length > limit) {
    imports.pop()
    return { imports, nextCursor: imports.at(-1)?.jobId }
  }
  return { imports }
}
