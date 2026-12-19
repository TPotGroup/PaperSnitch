import { listRequests } from '@papersnitch/contracts'
import { selectRequests } from '@papersnitch/db'
import type { Api } from '../../http.ts'

export function registerListRequestsRoute(app: Api) {
  return app.get(
    listRequests.path,
    ({ db, query }) => selectRequests(db, query),
    listRequests,
  )
}
