import { getArtifact } from '@papersnitch/contracts'
import { selectArtifact } from '@papersnitch/db'
import { NotFoundError } from 'elysia'
import type { Api } from '../../http.ts'

export function registerGetArtifactRoute(app: Api) {
  return app.get(
    getArtifact.path,
    async ({ db, params }) => {
      const result = await selectArtifact(db, params)
      if (!result) throw new NotFoundError()
      return result
    },
    getArtifact,
  )
}
