import type { Database } from '@papersnitch/db'
import { Elysia } from 'elysia'

export type Api = ReturnType<typeof createHttpApp>

export function createHttpApp(db: Database) {
  return new Elysia().decorate('db', db).onError(({ code, error, status }) => {
    if (code === 'VALIDATION' && error.type !== 'response')
      return status(422, 'Invalid request')
    if (code === 'NOT_FOUND') return status(404, 'Not found')
    return status(500, 'Internal error')
  })
}
