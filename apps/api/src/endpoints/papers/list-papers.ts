import { listPapers } from '@papersnitch/contracts'
import type { Api } from '../../http.ts'

export function listPapersRoute(app: Api) {
  return app.get(
    listPapers.path,
    ({ query, services }) => services.listPapers(query),
    listPapers,
  )
}
