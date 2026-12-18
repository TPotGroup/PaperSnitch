import { getPaper } from '@papersnitch/contracts'
import { and, asc, desc, eq, inArray, sql } from 'drizzle-orm'
import type { Database } from '../../connection/database.ts'
import { pages, papers, paperVersions as versions } from '../../paper.ts'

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
  const selected = requested?.length
    ? await db
        .select({ page: pages.pageNo, text: pages.body })
        .from(pages)
        .where(
          and(
            eq(pages.versionId, version.versionId),
            inArray(pages.pageNo, requested),
          ),
        )
        .orderBy(asc(pages.pageNo))
    : []
  if (requested && new Set(requested).size !== selected.length) return null
  return getPaper.response.parse({ ...version, pages: selected })
}
