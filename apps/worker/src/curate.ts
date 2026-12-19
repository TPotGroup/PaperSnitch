import { readFile } from 'node:fs/promises'
import { argv } from 'node:process'
import {
  createDatabase,
  queueCsv,
  scheduleSearch,
  selectCsvBatch,
  selectImportReport,
  setSearchActive,
  type Database,
} from '@papersnitch/db'

async function curate(db: Database) {
  const [action, value, option, ...extra] = argv.slice(2)
  if (!extra.length) {
    if (action === 'report' && value === undefined)
      return selectImportReport(db)
    if (value) {
      if (action === 'search')
        return scheduleSearch(db, { query: value, batchLimit: option })
      if (action === 'retry' && option)
        return queueCsv(db, await readFile(option, 'utf8'), value)
      if (option === undefined) {
        if (action === 'csv') return queueCsv(db, await readFile(value, 'utf8'))
        if (action === 'batch') return selectCsvBatch(db, value)
        if (action === 'pause' || action === 'resume')
          return setSearchActive(db, value, action === 'resume')
      }
    }
  }
  throw Error(
    'Expected csv <path>, batch <id>, retry <id> <path>, search <query> [limit], pause <id>, resume <id> or report',
  )
}

const db = createDatabase()
try {
  console.log(JSON.stringify(await curate(db)))
} finally {
  await db.$client.end()
}
