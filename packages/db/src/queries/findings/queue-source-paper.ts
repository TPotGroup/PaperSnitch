import { sourcePaper, type SourcePaper } from '@papersnitch/contracts'
import { sql } from 'drizzle-orm'
import type { Database } from '../../connection/database.ts'
import { submitImport } from '../imports/propose-paper.ts'

type Identifiers = Omit<SourcePaper, 'title'>
const identifiers = sourcePaper.omit({ title: true })
export async function queueSourcePaper(
  db: Pick<Database, 'transaction'>,
  paper: Identifiers,
) {
  const { pmcid, doi } = paper
  const ref = pmcid ?? doi
  if (!ref) return undefined
  return db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(
      ${(pmcid ? 'pmcid:' : 'doi:') + ref}, 1
    ))`)
    const {
      rows: [status],
    } = await tx.execute<{ known: boolean }>(sql`
      select exists (
        select 1 from paper_identifiers
        where (scheme, normalized_id) in (
          ('pmcid', ${pmcid ?? null}), ('doi', ${doi ?? null}), ('pmid', ${paper.pmid})
        )
      ) or exists (
        select 1 from import_jobs where normalized_ref in (${pmcid ?? null}, ${doi ?? null})
      ) as known
    `)
    if (status?.known) return undefined
    return submitImport(tx)({ ref, channel: 'schedule' })
  })
}

// Use the same lock and backlog limit as managed searches.
export async function queueFindingPapers(db: Pick<Database, 'transaction'>) {
  return db.transaction(async (tx) => {
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtextextended('managed-searches',1))`,
    )
    const { rows } = await tx.execute<Identifiers>(sql`
      with refs as (
        select distinct p->>'pmcid' pmcid, p->>'doi' doi, p->>'pmid' pmid
        from external_findings f cross join lateral jsonb_array_elements(f.papers) p
        where not f.withdrawn
      )
      select * from refs r
      where coalesce(pmcid,doi) is not null
      and not exists (select from import_jobs where normalized_ref = r.pmcid)
      and not exists (select from import_jobs where normalized_ref = r.doi)
      and not exists (select from paper_identifiers where scheme='pmcid' and normalized_id=r.pmcid)
      and not exists (select from paper_identifiers where scheme='doi' and normalized_id=r.doi)
      and not exists (select from paper_identifiers where scheme='pmid' and normalized_id=r.pmid)
      order by pmcid,doi
      limit (select greatest(0,least(20,200-count(*))) from import_jobs where state in ('queued','retry'))
    `)
    let count = 0
    for (const paper of rows)
      if (await queueSourcePaper(tx, identifiers.parse(paper))) count++
    return count
  })
}
