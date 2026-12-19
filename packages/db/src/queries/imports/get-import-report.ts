import { count, desc, isNull, sql } from 'drizzle-orm'
import type { Database } from '../../connection/database.ts'
import { csvRows, importJobs as jobs, savedSearches } from '../../import.ts'
import { resolvedTerms as terms } from '../../tags-and-categories.ts'
import { publicationYear } from '../papers/list-papers.ts'

export async function selectImportReport(db: Database) {
  const states = await db
    .select({ state: jobs.state, reason: jobs.reason, count: count() })
    .from(jobs)
    .groupBy(jobs.state, jobs.reason)
    .orderBy(jobs.state, desc(count()), jobs.reason)
  const unmapped = await db
    .select({
      source: terms.source,
      vocabulary: terms.vocabulary,
      termKey: terms.termKey,
      label: sql<string>`min(${terms.originalLabel})`,
      count: count(),
    })
    .from(terms)
    .where(isNull(terms.targetId))
    .groupBy(terms.source, terms.vocabulary, terms.termKey)
    .orderBy(desc(count()), terms.source, terms.vocabulary, terms.termKey)
    .limit(100)
  const { rows: coverage } = await db.execute(sql`
    with published as (
      select ${publicationYear} as year, count(*)::int as papers
      from papers p
      join lateral (select evidence from paper_versions where paper_id=p.id order by created_at desc,id desc limit 1) v on true
      group by 1
    ), years as (
      select generate_series(min(year),max(year)) as year from published
    )
    select year, coalesce(papers,0) as papers from years full join published using(year)
    order by year`)
  const searches = await db
    .select()
    .from(savedSearches)
    .orderBy(savedSearches.id)
  const batches = await db
    .select({ batchId: csvRows.batchId, rows: count() })
    .from(csvRows)
    .groupBy(csvRows.batchId)
    .orderBy(csvRows.batchId)
  return { states, unmapped, coverage, searches, batches }
}
