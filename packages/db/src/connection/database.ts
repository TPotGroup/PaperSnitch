import { drizzle } from 'drizzle-orm/node-postgres'
import { databaseEnv } from './env.ts'

export function createDatabase(source?: NodeJS.ProcessEnv) {
  return drizzle(databaseEnv(source).DATABASE_URL)
}

export type Database = ReturnType<typeof createDatabase>
