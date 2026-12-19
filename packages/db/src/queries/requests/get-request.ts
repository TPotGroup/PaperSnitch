import type { getRequest } from '@papersnitch/contracts'
import type { Database } from '../../connection/database.ts'
import { selectRequests } from './list-requests.ts'

export async function selectRequest(
  db: Pick<Database, 'execute'>,
  { requestId }: ReturnType<typeof getRequest.params.parse>,
) {
  const { requests } = await selectRequests(db, { requestId, limit: 1 })
  return requests[0] ?? null
}
