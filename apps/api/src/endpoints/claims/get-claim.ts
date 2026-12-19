import { getClaim } from '@papersnitch/contracts'
import { selectClaim } from '@papersnitch/db'
import { NotFoundError } from 'elysia'
import type { Api } from '../../http.ts'

export function registerGetClaimRoute(app: Api) {
  return app.get(
    getClaim.path,
    async ({ db, params }) => {
      const result = await selectClaim(db, params)
      if (!result) throw new NotFoundError()
      return result
    },
    getClaim,
  )
}
