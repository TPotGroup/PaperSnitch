import type { PreparedImport } from '@papersnitch/core'
import { and, eq, sql } from 'drizzle-orm'
import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import { pages, paperVersions, sourceRecords } from '../../paper.ts'
import { citations } from '../../reference.ts'
import { sourceTerms } from '../../tags-and-categories.ts'

export async function saveVersion(
  tx: Parameters<Parameters<NodePgDatabase['transaction']>[0]>[0],
  paperId: string,
  objectKey: string,
  publishedOn: string | null,
  { paper, location, document }: PreparedImport,
) {
  const [version] = await tx
    .insert(paperVersions)
    .values({
      paperId,
      objectKey,
      sha256: document.sha256,
      originUrl: location.url,
      licenceUrl: location.licence,
      attribution: location.attribution,
      publishedOn,
      evidence: { location, paper },
    })
    .returning({ id: paperVersions.id })
  if (!version) throw Error('Missing paper version')
  await tx.insert(pages).values(
    document.pages.map(({ pageNumber, text }) => ({
      versionId: version.id,
      pageNo: pageNumber,
      body: text,
    })),
  )
  for (const record of paper.records) {
    const { source, recordId, sourceUrl, retrievedAt, terms } = record
    const [saved] = await tx
      .insert(sourceRecords)
      .values({
        source,
        recordId,
        paperId,
        sourceUrl,
        retrievedAt: new Date(retrievedAt),
        metadata: record,
      })
      .onConflictDoUpdate({
        target: [sourceRecords.source, sourceRecords.recordId],
        set: {
          metadata: sql`${sourceRecords.metadata} || excluded.metadata`,
          sourceUrl,
          retrievedAt: new Date(retrievedAt),
        },
        setWhere: eq(sourceRecords.paperId, paperId),
      })
      .returning({ recordId: sourceRecords.recordId })
    if (!saved) throw Error('Source belongs to another paper')
    await tx
      .delete(sourceTerms)
      .where(
        and(eq(sourceTerms.source, source), eq(sourceTerms.recordId, recordId)),
      )
    if (terms.length)
      await tx.insert(sourceTerms).values(
        terms.map(({ key, vocabulary, originalLabel }) => ({
          source,
          recordId,
          termKey: key,
          vocabulary,
          originalLabel,
        })),
      )
    if (record.citations?.length)
      await tx.insert(citations).values(
        record.citations.map(({ entry, referenceNumber, doi }) => ({
          source,
          recordId,
          citingId: paperId,
          citingVersion: version.id,
          entry,
          refNumber: referenceNumber,
          citedIdentifier: doi,
        })),
      )
  }
}
