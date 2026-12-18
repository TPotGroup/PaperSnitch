import type { SubmitImport } from '@papersnitch/core'
import type { Database } from '../../connection/database.ts'
import { importJobs } from '../../import.ts'

export function submitImport(db: Pick<Database, 'insert'>): SubmitImport {
  return async ({ ref, channel }) => {
    const [job] = await db
      .insert(importJobs)
      .values({ normalizedRef: ref, channel })
      .returning({ jobId: importJobs.id })
    if (!job) throw Error('Missing import job')
    return { ...job, state: 'queued' }
  }
}
