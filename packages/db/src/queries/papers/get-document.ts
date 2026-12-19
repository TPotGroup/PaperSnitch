import type { getDocument } from '@papersnitch/contracts'
import type { SourceLocation } from '@papersnitch/core'
import { and, eq, sql } from 'drizzle-orm'
import type { Database } from '../../connection/database.ts'
import { paperVersions as versions } from '../../paper.ts'

export async function selectDocument(
  db: Database,
  { paperId, versionId }: ReturnType<typeof getDocument.params.parse>,
) {
  const [record] = await db
    .select({
      sha256: versions.sha256,
      key: versions.objectKey,
      location: sql<SourceLocation | null>`${versions.evidence}->'location'`,
    })
    .from(versions)
    .where(and(eq(versions.paperId, paperId), eq(versions.id, versionId)))
  return record
}
