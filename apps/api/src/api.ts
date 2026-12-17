import type { Database } from '@papersnitch/db'
import { registerListTagsRoute } from './endpoints/tags/list-tags.ts'
import { createHttpApp } from './http.ts'

export function createApi(db: Database) {
  return registerListTagsRoute(createHttpApp(db))
}
