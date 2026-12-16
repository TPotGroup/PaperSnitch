import { listTags } from '@papersnitch/contracts'
import type { Api } from '../../http.ts'

export function listTagsRoute(app: Api) {
  return app.get(
    listTags.path,
    ({ query, services }) => services.listTags(query),
    listTags,
  )
}
