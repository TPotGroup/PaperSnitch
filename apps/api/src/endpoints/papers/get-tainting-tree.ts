import { getTaintingTree } from '@papersnitch/contracts'
import { selectTaintingTree } from '@papersnitch/db'
import { NotFoundError } from 'elysia'
import type { Api } from '../../http.ts'

export function registerGetTaintingTreeRoute(app: Api) {
  return app.get(
    getTaintingTree.path,
    async ({ db, params }) => {
      const tree = await selectTaintingTree(db, params.paperId)
      if (!tree) throw new NotFoundError()
      return tree
    },
    getTaintingTree,
  )
}
