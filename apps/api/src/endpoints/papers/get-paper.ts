import { getPaper } from '@papersnitch/contracts'
import { selectPaper } from '@papersnitch/db'
import { NotFoundError } from 'elysia'
import type { Api } from '../../http.ts'

export function registerGetPaperRoute(app: Api) {
  return app.get(
    getPaper.path,
    async ({ db, params, query }) => {
      const result = await selectPaper(db, { ...params, ...query })
      if (!result) throw new NotFoundError()
      return result
    },
    getPaper,
  )
}
