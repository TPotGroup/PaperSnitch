import process from 'node:process'
import { paperRecords } from '../apps/web/src/paper-records.ts'

const checkedAt = new Date().toISOString()
const results = await Promise.all(
  paperRecords.map(async ({ doi }) => {
    try {
      const response = await globalThis.fetch('https://doi.org/' + doi, {
        signal: globalThis.AbortSignal.timeout(12000),
      })
      await response.body?.cancel()
      return { doi, checkedAt, status: response.status }
    } catch {
      return { doi, checkedAt, status: null }
    }
  }),
)
process.stdout.write(JSON.stringify(results, null, 2) + '\n')
