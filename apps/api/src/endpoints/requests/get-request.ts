import { getRequest } from '@papersnitch/contracts'
import { selectRequest } from '@papersnitch/db'
import { NotFoundError } from 'elysia'
import type { Api } from '../../http.ts'

export function registerGetRequestRoute(app: Api) {
  return app.get(
    getRequest.path,
    async ({ db, params }) => {
      const result = await selectRequest(db, params)
      if (!result) throw new NotFoundError()
      return result
    },
    getRequest,
  )
}
