import { listFindings } from '@papersnitch/contracts'
import { selectFindings } from '@papersnitch/db'
import type { Api } from '../../http.ts'

export function registerListFindingsRoute(app: Api) {
  return app.get(
    listFindings.path,
    ({ db, query }) => selectFindings(db, query),
    listFindings,
  )
}
