import { readFile } from 'node:fs/promises'
import { parseArgs } from 'node:util'
import { findingSnapshot, findingSource } from '@papersnitch/contracts'
import { refreshFindingSource } from './finding-sources/refresh.mjs'
import { sources } from './finding-sources/sources.mjs'

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: { refresh: { type: 'boolean' } },
})
if (positionals.length !== 1)
  throw Error('Supply one reviewed source manifest file')
const manifest = findingSource
  .extend({
    id: findingSource.shape.id.refine(
      (id) => !sources.some((source) => source.id === id),
    ),
    findings: findingSnapshot,
  })
  .parse(JSON.parse(await readFile(positionals[0], 'utf8')))
await refreshFindingSource(manifest, values)
