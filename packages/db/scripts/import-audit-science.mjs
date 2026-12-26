import { parseArgs } from 'node:util'
import { auditScience } from './finding-sources/audit-science.mjs'
import { refreshFindingSource } from './finding-sources/refresh.mjs'

const { values } = parseArgs({ options: { refresh: { type: 'boolean' } } })
await refreshFindingSource(auditScience, values)
