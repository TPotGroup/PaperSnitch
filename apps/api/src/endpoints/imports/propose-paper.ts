import { proposePaper } from '@papersnitch/contracts'
import type { Api } from '../../http.ts'

export function proposePaperRoute(app: Api) {
  return app.post(
    proposePaper.path,
    ({ body, actor, services }) => services.proposePaper(body, actor),
    { ...proposePaper, auth: true },
  )
}
