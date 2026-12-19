import { listInvestigations } from '@papersnitch/contracts'
import { selectInvestigations } from '@papersnitch/db'
import type { Api } from '../../http.ts'

export function registerListInvestigationsRoute(app: Api) {
  return app.get(
    listInvestigations.path,
    ({ db, query }) => selectInvestigations(db, query),
    listInvestigations,
  )
}
