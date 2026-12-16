import { getPaper } from '@papersnitch/contracts'
import type { Api } from '../../http.ts'

export function getPaperRoute(app: Api) {
  return app.get(
    getPaper.path,
    ({ params, query, services }) => services.getPaper({ ...params, ...query }),
    getPaper,
  )
}
