import { getImportStatus } from '@papersnitch/contracts'
import { readImportStatus } from '@papersnitch/core'
import { selectImportStatus } from '@papersnitch/db'
import type { Api } from '../../http.ts'

export function registerGetImportStatusRoute(app: Api) {
  return app.get(
    getImportStatus.path,
    ({ db, params }) => readImportStatus(params, selectImportStatus(db)),
    getImportStatus,
  )
}
