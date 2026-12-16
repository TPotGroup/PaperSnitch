import { URL } from 'node:url'
import { env } from 'node:process'
import { fileURLToPath } from 'node:url'
import pg from 'pg'
import { drizzle } from 'drizzle-orm/node-postgres'
import { migrate } from 'drizzle-orm/node-postgres/migrator'

if (!env.DATABASE_URL) throw Error('Set DATABASE_URL explicitly')
const client = new pg.Client({ connectionString: env.DATABASE_URL })
await client.connect()
try {
  await client.query('select pg_advisory_lock(810236)')
  await migrate(drizzle(client), {
    migrationsFolder: fileURLToPath(new URL('./drizzle/', import.meta.url)),
  })
} finally {
  await client.end()
}
