import { fileURLToPath, URL } from 'node:url'
import { drizzle } from 'drizzle-orm/node-postgres'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import pg from 'pg'
import { databaseEnv } from './src/connection/env.ts'

const client = new pg.Client({ connectionString: databaseEnv().DATABASE_URL })
await client.connect()
try {
  await client.query('select pg_advisory_lock(810236)')
  await migrate(drizzle(client), {
    migrationsFolder: fileURLToPath(new URL('./drizzle/', import.meta.url)),
  })
} finally {
  await client.end()
}
