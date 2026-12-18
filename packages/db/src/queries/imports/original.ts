import { eq } from 'drizzle-orm'
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres'
import type { Database } from '../../connection/database.ts'
import { paperVersions } from '../../paper.ts'

export async function withOriginal(
  db: Database,
  key: string,
  operation: (
    session: NodePgDatabase,
    paperId: string | undefined,
  ) => Promise<void>,
) {
  const client = await db.$client.connect()
  try {
    await client.query('select pg_advisory_lock(hashtextextended($1, 0))', [
      key,
    ])
    const session = drizzle(client)
    const [version] = await session
      .select({ paperId: paperVersions.paperId })
      .from(paperVersions)
      .where(eq(paperVersions.objectKey, key))
    await operation(session, version?.paperId)
    await client.query('select pg_advisory_unlock(hashtextextended($1, 0))', [
      key,
    ])
  } catch (error) {
    client.release(true)
    throw error
  }
  client.release()
}
