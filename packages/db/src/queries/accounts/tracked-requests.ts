import type {
  updateTrackedRequests as command,
  SignInProvider,
} from '@papersnitch/contracts'
import { eq } from 'drizzle-orm'
import type { Database } from '../../connection/database.ts'
import { operators, operatorSessions as sessions } from '../../identity.ts'
import { activeSession } from './sessions.ts'

export function trackedOwner(
  db: Pick<Database, 'select'>,
  digest: string,
  providers: SignInProvider[],
) {
  return db
    .select({ id: operators.id, items: operators.trackedRequests })
    .from(sessions)
    .innerJoin(operators, eq(operators.id, sessions.operatorId))
    .where(activeSession(digest, providers))
}

export async function listTrackedRequests(
  db: Database,
  digest: string,
  providers: SignInProvider[],
) {
  if (!digest || !providers.length) return null
  const [row] = await trackedOwner(db, digest, providers)
  return row?.items ?? null
}

export async function updateTrackedRequests(
  db: Database,
  digest: string,
  providers: SignInProvider[],
  input: ReturnType<typeof command.body.parse>,
) {
  if (!digest || !providers.length) return null
  return db.transaction(async (tx) => {
    const [row] = await trackedOwner(tx, digest, providers).for('update', {
      of: operators,
    })
    if (!row) return null
    const items = new Map(row.items.map((item) => [item.id, item]))
    switch (input.action) {
      case 'follow':
        if (!items.has(input.item.id)) items.set(input.item.id, input.item)
        break
      case 'unfollow':
        items.delete(input.id)
        break
      case 'read': {
        const item = items.get(input.id)
        if (item?.kind === 'question')
          items.set(input.id, { ...item, seen: input.seen })
        break
      }
      case 'merge':
        for (const item of input.items)
          if (!items.has(item.id)) items.set(item.id, item)
        break
    }
    if (items.size > 500) return 'full' as const
    const next = [...items.values()]
    await tx
      .update(operators)
      .set({ trackedRequests: next })
      .where(eq(operators.id, row.id))
    return next
  })
}
