import { getPaper } from '@papersnitch/contracts'
import { and, asc, desc, eq, inArray, sql } from 'drizzle-orm'
import type { Database } from '../../connection/database.ts'
import {
  pages,
  paperIdentifiers,
  papers,
  paperVersions as versions,
} from '../../paper.ts'

type Input = ReturnType<typeof getPaper.params.parse> &
  ReturnType<typeof getPaper.query.parse>

export async function selectPaper(
  db: Database,
  { paperId, versionId, pages: requested }: Input,
) {
  const [version] = await db
    .select({
      paperId: papers.id,
      versionId: versions.id,
      title: sql`coalesce(${versions.evidence} #>> '{paper,title}',${papers.title})`,
      authors: sql`coalesce(${versions.evidence} #> '{paper,authors}','[]')`,
      authorOrcids: sql`${versions.evidence} #> '{paper,authorOrcids}'`,
      journal: sql`${versions.evidence} #>> '{paper,journal}'`,
      published: sql`${versions.evidence} #>> '{paper,published}'`,
      abstract: sql`${versions.evidence} #>> '{paper,abstract}'`,
      notices: sql`coalesce(${versions.evidence} #> '{location,notices}','[]')`,
      pdfUrl: versions.originUrl,
      licenceUrl: versions.licenceUrl,
      attribution: versions.attribution,
      pageCount: sql`(select count(*)::int from pages where version_id=${versions.id})`,
    })
    .from(versions)
    .innerJoin(papers, eq(papers.id, versions.paperId))
    .where(
      and(
        eq(versions.paperId, paperId),
        versionId ? eq(versions.id, versionId) : undefined,
      ),
    )
    .orderBy(desc(versions.createdAt), desc(versions.id))
    .limit(1)
  if (!version) return null
  const history = await db
    .select({
      versionId: versions.id,
      published: sql`${versions.evidence} #>> '{paper,published}'`,
      sha256: versions.sha256,
    })
    .from(versions)
    .where(eq(versions.paperId, paperId))
    .orderBy(desc(versions.createdAt), desc(versions.id))
  const identifiers = await db
    .select({
      scheme: paperIdentifiers.scheme,
      value: paperIdentifiers.normalizedId,
    })
    .from(paperIdentifiers)
    .where(eq(paperIdentifiers.paperId, paperId))
    .orderBy(asc(paperIdentifiers.scheme))
  const { rows } = await db.execute<{
    id: string
  }>(sql`select distinct target_id as id from resolved_terms join source_records using(source,record_id)
    where paper_id=${paperId} and target_kind='tag' order by target_id`)
  const selected = requested?.length
    ? await db
        .select({ page: pages.pageNo, text: pages.body })
        .from(pages)
        .where(
          and(
            eq(pages.versionId, version.versionId),
            requested === 'all' ? undefined : inArray(pages.pageNo, requested),
          ),
        )
        .orderBy(asc(pages.pageNo))
    : []
  if (
    requested &&
    requested !== 'all' &&
    new Set(requested).size !== selected.length
  )
    return null
  const { authorOrcids, ...details } = version
  return getPaper.response.parse({
    ...details,
    ...(authorOrcids ? { authorOrcids } : {}),
    versions: history,
    identifiers,
    tagIds: rows.map((row) => row.id),
    pages: selected,
  })
}
