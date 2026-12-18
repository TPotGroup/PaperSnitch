import { listPapers } from '@papersnitch/contracts'
import { selectPapers } from '@papersnitch/db'
import type { Api } from '../../http.ts'

export function registerListPapersRoute(app: Api) {
  return app.get(
    listPapers.path,
    ({ db, query }) => selectPapers(db, query),
    listPapers,
  )
}
