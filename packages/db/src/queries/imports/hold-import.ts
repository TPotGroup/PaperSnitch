import type { HeldImport } from '@papersnitch/core'
import type { Database } from '../../connection/database.ts'
import { importJobs } from '../../import.ts'
import { activeClaim, type Claim } from './claim-import.ts'

export async function holdImport(
  db: Database,
  job: Claim,
  { reason, records }: HeldImport,
) {
  await db
    .update(importJobs)
    .set({
      state: reason === 'missing-record' ? 'rejected' : 'held',
      reason,
      records,
      leaseUntil: null,
    })
    .where(activeClaim(job))
}
