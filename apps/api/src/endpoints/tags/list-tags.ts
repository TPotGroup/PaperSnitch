import { listTags } from '@papersnitch/contracts'
import { selectTags } from '@papersnitch/db'
import type { Api } from '../../http.ts'

export function registerListTagsRoute(app: Api) {
  return app.get(listTags.path, ({ db }) => selectTags(db), listTags)
}
