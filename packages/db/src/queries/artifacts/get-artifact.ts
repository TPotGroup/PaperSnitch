import { getArtifact } from '@papersnitch/contracts'
import { eq, sql } from 'drizzle-orm'
import { artifacts } from '../../claim.ts'
import type { Database } from '../../connection/database.ts'

export async function selectArtifact(
  db: Pick<Database, 'select'>,
  { artifactId }: ReturnType<typeof getArtifact.params.parse>,
) {
  const [file] = await db
    .select({
      artifactId: artifacts.id,
      findingId: artifacts.findingId,
      path: artifacts.path,
      bytes: sql<number>`octet_length(${artifacts.content})`,
      sha256: artifacts.sha256,
      content: artifacts.content,
    })
    .from(artifacts)
    .where(eq(artifacts.id, artifactId))
  return file ? getArtifact.response.parse(file) : null
}
