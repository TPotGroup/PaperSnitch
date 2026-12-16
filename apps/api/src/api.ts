import { getThreadRoute } from './endpoints/discussions/get-thread.ts'
import { listQuestionsRoute } from './endpoints/discussions/list-questions.ts'
import { getImportStatusRoute } from './endpoints/imports/get-import-status.ts'
import { proposePaperRoute } from './endpoints/imports/propose-paper.ts'
import { getPaperRoute } from './endpoints/papers/get-paper.ts'
import { listPapersRoute } from './endpoints/papers/list-papers.ts'
import { listTagsRoute } from './endpoints/tags/list-tags.ts'
import { createHttpApp } from './http.ts'
import type { Dependencies } from './services.ts'

export function createApi(deps: Dependencies) {
  const app = createHttpApp(deps)
  getThreadRoute(app)
  listQuestionsRoute(app)
  getImportStatusRoute(app)
  proposePaperRoute(app)
  getPaperRoute(app)
  listPapersRoute(app)
  listTagsRoute(app)
  return app
}
