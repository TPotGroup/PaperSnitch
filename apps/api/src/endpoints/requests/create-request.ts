import { createRequest } from '@papersnitch/contracts'
import { submitWebRequest } from '@papersnitch/db'
import type { Api } from '../../http.ts'

export function registerCreateRequestRoute(app: Api) {
  return app.post(
    createRequest.path,
    ({ db, body }) => submitWebRequest(db, body),
    createRequest,
  )
}
