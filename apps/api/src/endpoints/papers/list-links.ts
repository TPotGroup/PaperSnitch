import { listLinks } from '@papersnitch/contracts'
import { selectLinks } from '@papersnitch/db'
import type { Api } from '../../http.ts'

export function registerListLinksRoute(app: Api) {
  return app.get(
    listLinks.path,
    ({ db, params, query }) => selectLinks(db, { ...params, ...query }),
    listLinks,
  )
}
