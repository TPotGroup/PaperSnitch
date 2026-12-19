import { listPapers, reference } from '@papersnitch/contracts'
import { sql } from 'drizzle-orm'
import type { Database } from '../../connection/database.ts'

export const publicationYear = sql`coalesce(extract(year from p.published_on)::int,
        substring(v.evidence #>> '{paper,published}' from '^[0-9]{4}')::int)`

type Input = ReturnType<typeof listPapers.query.parse>

function search({ title, broaden }: Input) {
  if (!title) return sql.empty()
  const id = reference.safeParse(title).data
  if (id)
    return sql`and p.id = (select paper_id from paper_identifiers
      where scheme = ${id.startsWith('PMC') ? 'pmcid' : 'doi'} and normalized_id = ${id})`
  const terms = sql`plainto_tsquery('simple', ${title})`
  return sql`and (to_tsvector('simple', p.title) @@ ${terms}
    or to_tsvector('simple', v.evidence #>> '{paper,authors}') @@ ${terms}
    ${broaden === 'abstract' ? sql`or to_tsvector('simple', v.evidence #>> '{paper,abstract}') @@ ${terms}` : sql.empty()})`
}

export async function selectPapers(db: Database, input: Input) {
  const { cursor, limit, tagIds = [], categoryId, year } = input
  const selected = sql`${sql.param(tagIds)}::text[]`
  const category = categoryId ? sql`${categoryId} = any(categories)` : sql`true`
  // Count across all matches. Only the requested page needs the preview and byline.
  const { rows } = await db.execute(sql`
    with candidates as (
      select p.id, p.title, v.id as version, ${publicationYear} as year, t.tags, t.categories
      from papers p
      join lateral (
        select id, evidence from paper_versions where paper_id=p.id
        order by created_at desc, id desc limit 1
      ) v on true
      cross join lateral (
        select coalesce(array_agg(distinct target_id order by target_id)
                 filter (where target_kind='tag'), '{}') as tags,
               array_agg(distinct category_id) filter (where category_id is not null) as categories
        from resolved_terms join source_records using (source,record_id)
        where paper_id=p.id
      ) t
      where true ${search(input)} ${year ? sql`and ${publicationYear}=${year}` : sql.empty()}
    ), tagged as (
      select * from candidates where tags @> ${selected}
    ), matches as (
      select * from tagged where ${category}
    ), page as (
      select m.id as "paperId", m.version as "versionId", m.title, m.year,
        coalesce(v.evidence #> '{paper,authors}', '[]') as authors, m.tags as "tagIds",
        case when length(v.evidence #>> '{paper,abstract}') > 360
             then left(v.evidence #>> '{paper,abstract}', 360) || '…'
             else v.evidence #>> '{paper,abstract}' end as "abstractPreview"
      from matches m join paper_versions v on v.id=m.version
      ${cursor ? sql`where m.id > ${cursor}` : sql.empty()}
      order by m.id limit ${limit + 1}
    )
    select coalesce((select jsonb_agg(page order by "paperId") from page), '[]') as papers,
      (select count(*)::int from matches) as total,
      coalesce((select jsonb_object_agg(tag, n) from (
        select tag, count(*) n from matches, unnest(tags) tag group by tag
      ) counts), '{}') as "tagCounts",
      coalesce((select jsonb_object_agg(category, n) from (
        select category, count(*) n from tagged, unnest(categories) category group by category
      ) counts), '{}') as "categoryCounts",
      coalesce((select jsonb_object_agg(tag, (
        select count(*) from candidates where ${category} and tags @> array_remove(${selected}, tag)
      )) from unnest(${selected}) tag), '{}') as "withoutTagCounts"`)
  const result = listPapers.response.parse(rows[0])
  if (result.papers.length > limit) {
    result.papers.pop()
    result.nextCursor = result.papers.at(-1)?.paperId
  }
  return result
}
