import {
  claimImport,
  holdImport,
  importsPaused,
  publishImport,
  retryImport,
  withOriginal,
  type Database,
} from '@papersnitch/db'
import { preparePaper } from './prepare-paper.ts'
import { originalKey, type originalStore } from './storage.ts'

export async function runImport(
  db: Database,
  store: ReturnType<typeof originalStore>,
) {
  if (await importsPaused(db)) return false
  const job = await claimImport(db)
  if (!job) return false
  try {
    const result = await preparePaper(job.ref, db)
    if (result.status === 'held') await holdImport(db, job, result)
    else {
      const { sha256, bytes } = result.document
      const key = originalKey(sha256)
      await withOriginal(db, key, async (session, paperId) => {
        if (!paperId) await store.put(key, sha256, bytes)
        await publishImport(session, job, result, key, paperId)
      })
    }
  } catch {
    await retryImport(db, job)
  }
  return true
}
