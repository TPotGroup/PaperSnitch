import { getThread } from '@papersnitch/contracts'
import type { Api } from '../../http.ts'

export function getThreadRoute(app: Api) {
  return app.get(
    getThread.path,
    ({ params, services }) => services.getThread(params),
    getThread,
  )
}
