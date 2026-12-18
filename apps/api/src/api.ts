import type { Database } from '@papersnitch/db'
import { registerGetImportStatusRoute } from './endpoints/imports/get-import-status.ts'
import { registerListImportsRoute } from './endpoints/imports/list-imports.ts'
import { registerProposePaperRoute } from './endpoints/imports/propose-paper.ts'
import { registerListTagsRoute } from './endpoints/tags/list-tags.ts'
import { createHttpApp } from './http.ts'

export function createApi(db: Database) {
  const app = createHttpApp(db)
  registerListTagsRoute(app)
  registerProposePaperRoute(app)
  registerListImportsRoute(app)
  registerGetImportStatusRoute(app)
  return app
}
