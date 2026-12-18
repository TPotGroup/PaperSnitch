import { getThread } from '@papersnitch/contracts'
import { selectThread } from '@papersnitch/db'
import { NotFoundError } from 'elysia'
import type { Api } from '../../http.ts'

export function registerGetThreadRoute(app: Api) {
  return app.get(
    getThread.path,
    async ({ db, params }) => {
      const result = await selectThread(db, params)
      if (!result) throw new NotFoundError()
      return result
    },
    getThread,
  )
}
