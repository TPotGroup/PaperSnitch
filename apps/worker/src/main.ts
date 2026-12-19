import { once } from 'node:process'
import { setTimeout } from 'node:timers/promises'
import { createDatabase } from '@papersnitch/db'
import { runImport } from './import.ts'
import { runSearch } from './search.ts'
import { originalStore } from './storage.ts'

const store = originalStore()
const db = createDatabase()
const controller = new AbortController()
function stop() {
  controller.abort()
}
once('SIGINT', stop)
once('SIGTERM', stop)
let nextCleanup = 0
try {
  while (!controller.signal.aborted) {
    try {
      if (Date.now() >= nextCleanup) {
        nextCleanup = Date.now() + 3600000
        await store.clean(db)
      }
      await runSearch(db)
      if (!(await runImport(db, store))) await setTimeout(1000)
    } catch {
      console.error('Import worker unavailable')
      await setTimeout(5000)
    }
  }
} finally {
  store.close()
  await db.$client.end()
}
