import type { Database } from '@papersnitch/db'
import { registerGetThreadRoute } from './endpoints/discussions/get-thread.ts'
import { registerListQuestionsRoute } from './endpoints/discussions/list-questions.ts'
import { registerGetImportStatusRoute } from './endpoints/imports/get-import-status.ts'
import { registerListImportsRoute } from './endpoints/imports/list-imports.ts'
import { registerProposePaperRoute } from './endpoints/imports/propose-paper.ts'
import { registerGetPaperRoute } from './endpoints/papers/get-paper.ts'
import { registerListLinksRoute } from './endpoints/papers/list-links.ts'
import { registerListPapersRoute } from './endpoints/papers/list-papers.ts'
import { registerListTagsRoute } from './endpoints/tags/list-tags.ts'
import { createHttpApp } from './http.ts'
import { registerMcp } from './mcp/route.ts'

export function createApi(db: Database) {
  const app = createHttpApp(db)
  registerListTagsRoute(app)
  registerProposePaperRoute(app)
  registerListImportsRoute(app)
  registerGetImportStatusRoute(app)
  registerListPapersRoute(app)
  registerGetPaperRoute(app)
  registerListLinksRoute(app)
  registerListQuestionsRoute(app)
  registerGetThreadRoute(app)
  registerMcp(app)
  return app
}
