import { proposePaper } from '@papersnitch/contracts'
import { importOne } from '@papersnitch/core'
import { submitImport } from '@papersnitch/db'
import type { Api } from '../../http.ts'

export function registerProposePaperRoute(app: Api) {
  return app.post(
    proposePaper.path,
    ({ db, body }) => importOne(body, 'web', submitImport(db)),
    proposePaper,
  )
}
