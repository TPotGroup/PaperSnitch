import { spawn } from 'node:child_process'
import { writeFile } from 'node:fs/promises'
import { env, once } from 'node:process'
import { setTimeout } from 'node:timers/promises'
import { createDatabase, provisionSearches } from '@papersnitch/db'
import { runImport } from './import.ts'
import { runSearch } from './search.ts'
import { originalStore } from './storage.ts'

const provision = env.PAPERSNITCH_PROVISION === '1'
const store = originalStore()
const db = createDatabase()
const controller = new AbortController()
function stop() {
  controller.abort()
}
once('SIGINT', stop)
once('SIGTERM', stop)
let nextCleanup = 0
let nextFindings = 0
let nextHeartbeat = 0
try {
  if (provision) await provisionSearches(db)
  while (!controller.signal.aborted) {
    try {
      if (Date.now() >= nextCleanup) {
        nextCleanup = Date.now() + 3600000
        await store.clean(db)
      }
      if (provision && Date.now() >= nextFindings) {
        nextFindings = Date.now() + 15 * 60_000
        const job = spawn(
          'node',
          ['packages/db/scripts/import-findings.mjs', '--scheduled'],
          {
            stdio: 'inherit',
            signal: controller.signal,
            timeout: 10 * 60_000,
          },
        )
        job.on('error', () => {
          if (!controller.signal.aborted)
            console.error('Cannot start findings import')
        })
        job.on('exit', (code) => {
          if (code !== 0 && !controller.signal.aborted)
            console.error('Findings import incomplete')
        })
      }
      await runSearch(db, provision)
      if (!(await runImport(db, store))) await setTimeout(1000)
      if (env.WORKER_HEARTBEAT && Date.now() >= nextHeartbeat) {
        await writeFile(env.WORKER_HEARTBEAT, String(Date.now()))
        nextHeartbeat = Date.now() + 30_000
      }
    } catch {
      console.error('Import worker unavailable')
      await setTimeout(5000)
    }
  }
} finally {
  store.close()
  await db.$client.end()
}
