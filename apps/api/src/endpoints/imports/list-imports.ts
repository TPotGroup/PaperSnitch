import { listImports } from '@papersnitch/contracts'
import { selectImports } from '@papersnitch/db'
import type { Api } from '../../http.ts'

export function registerListImportsRoute(app: Api) {
  return app.get(
    listImports.path,
    ({ db, query }) => selectImports(db, query),
    listImports,
  )
}
