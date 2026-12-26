import console from 'node:console'
import process from 'node:process'
import { parseArgs } from 'node:util'
import { createDatabase } from '../src/connection/database.ts'
import { queueFindingPapers } from '../src/queries/findings/queue-source-paper.ts'
import { refreshFindingSource } from './finding-sources/refresh.mjs'
import { sources } from './finding-sources/sources.mjs'

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: {
    scheduled: { type: 'boolean' },
    refresh: { type: 'boolean' },
    snapshots: { type: 'boolean' },
  },
})
if (values.scheduled) values.snapshots = true
if (values.refresh && values.snapshots)
  throw Error('Choose --refresh or --snapshots')
const selected = sources.filter(
  ({ id }) => !positionals.length || positionals.includes(id),
)
if (positionals.some((id) => !selected.some((source) => source.id === id)))
  throw Error(
    'Choose sources from ' + sources.map((source) => source.id).join(', '),
  )
for (const source of selected) {
  try {
    await refreshFindingSource(source, values)
  } catch (error) {
    console.error(source.name, error)
    process.exitCode = 1
  }
}

if (values.scheduled) {
  const db = createDatabase()
  try {
    console.log(
      'Queued',
      await queueFindingPapers(db),
      'papers from independent research',
    )
  } finally {
    await db.$client.end()
  }
}
