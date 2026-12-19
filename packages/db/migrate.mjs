import { fileURLToPath, URL } from 'node:url'
import { readMigrationFiles } from 'drizzle-orm/migrator'
import { drizzle } from 'drizzle-orm/node-postgres'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import pg from 'pg'
import { databaseEnv } from './src/connection/env.ts'

const client = new pg.Client({ connectionString: databaseEnv().DATABASE_URL })
await client.connect()
try {
  await client.query('select pg_advisory_lock(810236)')
  const config = {
    migrationsFolder: fileURLToPath(new URL('./drizzle/', import.meta.url)),
  }
  const migrations = readMigrationFiles(config)
  const {
    rows: [journal],
  } = await client.query(
    "select to_regclass('drizzle.__drizzle_migrations') as name",
  )
  if (journal.name) {
    const { rows } = await client.query(
      'select created_at, hash from drizzle.__drizzle_migrations order by id',
    )
    for (const [i, applied] of rows.entries()) {
      const file = migrations[i]
      if (
        file?.folderMillis !== Number(applied.created_at) ||
        file.hash !== applied.hash
      )
        throw Error(
          'Migration history differs at entry ' +
            (i + 1) +
            '. Check the release and database before migrating.',
        )
    }
  }
  await migrate(drizzle(client), config)
} finally {
  await client.end()
}
