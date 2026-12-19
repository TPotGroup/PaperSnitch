import { listDiscussions } from '@papersnitch/contracts'
import { selectDiscussions } from '@papersnitch/db'
import type { Api } from '../../http.ts'

export function registerListDiscussionsRoute(app: Api) {
  return app.get(
    listDiscussions.path,
    ({ db, params, query }) => selectDiscussions(db, { ...params, ...query }),
    listDiscussions,
  )
}
