import { getImportStatus } from '@papersnitch/contracts'
import type { Api } from '../../http.ts'

export function getImportStatusRoute(app: Api) {
  return app.get(
    getImportStatus.path,
    ({ params, actor, services }) => services.getImportStatus(params, actor),
    { ...getImportStatus, auth: true },
  )
}
