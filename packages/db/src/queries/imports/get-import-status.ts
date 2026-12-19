import type { ReadImport } from '@papersnitch/core'
import { eq } from 'drizzle-orm'
import type { Database } from '../../connection/database.ts'
import { importJobs } from '../../import.ts'

export function selectImportStatus(db: Database): ReadImport {
  return async ({ jobId }) => {
    const [job] = await db
      .select({
        ref: importJobs.normalizedRef,
        state: importJobs.state,
        paperId: importJobs.paperId,
        reason: importJobs.reason,
      })
      .from(importJobs)
      .where(eq(importJobs.id, jobId))
    if (!job) return null
    const { ref, state, paperId, reason } = job
    if (state === 'published' || state === 'existing') {
      if (!paperId) throw Error('Missing paper')
      return { jobId, ref, state, paperId }
    }
    return { jobId, ref, state, ...(reason && { reason }) }
  }
}
