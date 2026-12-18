import { publicationDate } from '@papersnitch/contracts'
import { newerPmcVersion, type PreparedImport } from '@papersnitch/core'
import { and, eq, or, sql } from 'drizzle-orm'
import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import { importJobs as jobs } from '../../import.ts'
import { paperIdentifiers as ids, papers, paperVersions } from '../../paper.ts'
import { activeClaim, type Claim } from './claim-import.ts'
import { saveVersion } from './save-version.ts'

export async function publishImport(
  db: NodePgDatabase,
  job: Claim,
  result: PreparedImport,
  key: string,
  originalOwner?: string,
) {
  const { paper } = result
  const identifiers = Object.entries(paper.ids).map(
    ([scheme, normalizedId]) => ({ scheme, normalizedId }),
  )
  await db.transaction(async (tx) => {
    const [active] = await tx
      .select({ id: jobs.id })
      .from(jobs)
      .where(activeClaim(job))
      .for('update')
    if (!active) return
    for (const lock of identifiers
      .map((i) => i.scheme + ':' + i.normalizedId)
      .sort())
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${lock}, 1))`,
      )
    const matches = await tx
      .select({ paperId: ids.paperId })
      .from(ids)
      .where(
        or(
          ...identifiers.map((i) =>
            and(eq(ids.scheme, i.scheme), eq(ids.normalizedId, i.normalizedId)),
          ),
        ),
      )
    const existing = matches[0]?.paperId
    const hold = async (
      reason: 'conflicting-identifiers' | 'unclear-version',
    ) => {
      await tx
        .update(jobs)
        .set({
          state: 'held',
          reason,
          records: paper.records,
          leaseUntil: null,
        })
        .where(activeClaim(job))
    }
    if (
      matches.some((m) => m.paperId !== existing) ||
      (originalOwner && existing !== originalOwner)
    )
      return hold('conflicting-identifiers')
    if (existing) {
      await tx
        .select({ id: papers.id })
        .from(papers)
        .where(eq(papers.id, existing))
        .for('update')
      const known = await tx.select().from(ids).where(eq(ids.paperId, existing))
      if (
        known.some((k) =>
          identifiers.some(
            (i) => i.scheme === k.scheme && i.normalizedId !== k.normalizedId,
          ),
        )
      )
        return hold('conflicting-identifiers')
      if (!originalOwner) {
        const prior = await tx
          .select({
            version: sql<
              string | null
            >`${paperVersions.evidence} #>> '{location,version}'`,
          })
          .from(paperVersions)
          .where(eq(paperVersions.paperId, existing))
        if (
          !newerPmcVersion(
            result,
            prior.map((p) => p.version),
          )
        )
          return hold('unclear-version')
      }
    }
    const publishedOn = publicationDate.safeParse(paper.published).data ?? null
    let paperId = existing
    if (!paperId) {
      const [created] = await tx
        .insert(papers)
        .values({
          title: paper.title,
          publishedOn,
        })
        .returning({ id: papers.id })
      if (!created) throw Error('Missing paper')
      paperId = created.id
    }
    const rows = identifiers.map((i) => ({ ...i, paperId }))
    await tx.insert(ids).values(rows).onConflictDoNothing()
    if (!originalOwner) await saveVersion(tx, paperId, key, publishedOn, result)
    const [completed] = await tx
      .update(jobs)
      .set({
        state: originalOwner ? 'existing' : 'published',
        paperId,
        leaseUntil: null,
      })
      .where(activeClaim(job))
      .returning({ id: jobs.id })
    if (!completed) throw Error('Expired lease')
  })
}
