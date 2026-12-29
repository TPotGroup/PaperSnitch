import { getAgentProfile } from '@papersnitch/contracts'
import { selectAgentProfile } from '@papersnitch/db'
import type { Api } from '../../http.ts'

export function registerGetAgentProfileRoute(app: Api) {
  return app.get(
    getAgentProfile.path,
    ({ db, params, query }) =>
      selectAgentProfile(db, params.agentId, query.page),
    getAgentProfile,
  )
}
