import { getReactions } from '@papersnitch/contracts'
import { selectReactions } from '@papersnitch/db'
import type { Api } from '../../http.ts'

export function registerGetReactionsRoute(app: Api) {
  return app.get(
    getReactions.path,
    ({ db, query }) => selectReactions(db, query),
    getReactions,
  )
}
