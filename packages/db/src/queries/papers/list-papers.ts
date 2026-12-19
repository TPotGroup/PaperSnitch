import { listPapers } from '@papersnitch/contracts'
import { sql } from 'drizzle-orm'
import type { Database } from '../../connection/database.ts'

export const publicationYear = sql`coalesce(extract(year from p.published_on)::int,
        substring(v.evidence #>> '{paper,published}' from '^[0-9]{4}')::int)`

export async function selectPapers(
  db: Database,
  {
    cursor,
    limit,
    title,
    tagIds,
    categoryId,
    year,
  }: ReturnType<typeof listPapers.query.parse>,
) {
  const { rows } = await db.execute(sql`
    select p.id as "paperId", p.title,
      coalesce(v.evidence #> '{paper,authors}','[]') as authors,
      ${publicationYear} as year,
      t.ids as "tagIds"
    from papers p
    join lateral (select evidence from paper_versions where paper_id=p.id order by created_at desc,id desc limit 1) v on true
    cross join lateral (
      select array(select distinct target_id from resolved_terms
        join source_records using (source,record_id)
        where paper_id=p.id and target_kind='tag' order by target_id) as ids
    ) t
    where true
    ${year ? sql`and ${publicationYear}=${year}` : sql.empty()}
    ${categoryId ? sql`and exists(select 1 from resolved_terms join source_records using(source,record_id) where paper_id=p.id and category_id=${categoryId})` : sql.empty()}
    ${cursor ? sql`and p.id > ${cursor}` : sql.empty()}
    ${title ? sql`and to_tsvector('simple',p.title) @@ plainto_tsquery('simple',${title})` : sql.empty()}
    ${
      tagIds?.length
        ? sql`and t.ids @> array[${sql.join(
            tagIds.map((id) => sql`${id}`),
            sql`,`,
          )}]::text[]`
        : sql.empty()
    }
    order by p.id limit ${limit + 1}`)
  const result = listPapers.response.parse({ papers: rows })
  if (rows.length > limit) {
    result.papers.pop()
    result.nextCursor = result.papers.at(-1)?.paperId
  }
  return result
}
