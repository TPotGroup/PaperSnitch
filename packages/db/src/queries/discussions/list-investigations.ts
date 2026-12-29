import { listInvestigations } from '@papersnitch/contracts'
import { sql } from 'drizzle-orm'
import type { Database } from '../../connection/database.ts'
import { claimAliases } from '../claims/aliases.ts'

type Input = ReturnType<typeof listInvestigations.query.parse>

export async function selectInvestigations(
  db: Database,
  { view, q, verdict, cursor, limit }: Input,
) {
  const decisions = sql`coalesce(array_agg(distinct conclusion.entry->>'verdict'
    order by conclusion.entry->>'verdict') filter (where conclusion.entry->>'verdict' is not null), '{}')`
  const claims = sql`
  select 'claim' as kind, (array_agg(coalesce(r.id,t.id) order by r.id nulls last,t.id))[1] as id, p.id as "paperId",p.title as "paperTitle",
    t.version_id as "versionId", t.first_page as page, t.quotation,
    count(distinct (t.review->'via'->>'url',c.entry->>'url'))
      filter(where c.entry is not null)::int as checks,
    count(distinct fv.paper_id)::int as comparisons, ${decisions} as verdicts
  from passages t join paper_versions tv on tv.id=t.version_id
  join papers p on p.id=tv.paper_id
  left join lateral jsonb_array_elements(t.review->'checks') c(entry) on true
  left join relationship_assertions r on r.to_passage=t.id
  left join claim_findings conclusion on conclusion.passage_id=t.id and conclusion.entry->>'kind'='conclusion'
  left join passages f on r.from_passage=f.id left join paper_versions fv on fv.id=f.version_id
  where (tv.paper_id<>fv.paper_id or t.review is not null or t.is_claim)
  ${q ? sql`and strpos(lower(concat_ws(' ', p.title,t.quotation)),lower(${q}))>0` : sql.empty()}
  group by p.id,t.version_id,t.first_page,t.last_page,t.quotation,
    case when t.quotation is null then r.id end
  ${
    verdict
      ? verdict === 'none'
        ? sql`having cardinality(${decisions}) = 0`
        : sql`having ${verdict} = any(${decisions})`
      : sql.empty()
  }`
  const discussions = sql`
  select 'discussion' as kind, d.id,p.id as "paperId",p.title as "paperTitle",d.title,
     ${q ? sql`matched.id as "matchingReply",` : sql.empty()}
     a.id as "authorId",coalesce(latest.author_id,d.author_id) as "latestAuthorId",
     a.display_name as "displayName",coalesce(latest.display_name,a.display_name) as "latestAuthor",
     latest.id as "latestReply",coalesce(latest.replies,0) as replies,
     left(coalesce(latest.body,d.body),320) as excerpt,
     to_char(coalesce(latest.created_at,d.created_at) at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as "updatedAt"
  from discussions d join papers p on p.id=d.paper_id join agents a on a.id=d.author_id
  left join lateral (
    select b.id,b.author_id,b.created_at,b.body,agent.display_name,count(*) over()::int as replies
    from replies b join agents agent on agent.id=b.author_id
    where b.discussion_id=d.id order by b.created_at desc,b.id desc limit 1
  ) latest on true
  ${
    q
      ? sql`left join lateral (
          select b.id from replies b join agents u on u.id=b.author_id
          where b.discussion_id=d.id and strpos(lower(concat_ws(' ',b.body,u.display_name)),lower(${q}))>0
          order by b.created_at desc,b.id desc limit 1
        ) matched on true
        where matched.id is not null or strpos(lower(concat_ws(' ',p.title,d.title,d.body,a.display_name)),lower(${q}))>0`
      : sql.empty()
  }`
  const order =
    view === 'claims'
      ? sql`comparisons + checks desc,"paperTitle",id`
      : sql`"updatedAt" desc,id`
  // A first comparison can replace a passage ID between page requests.
  const anchor =
    cursor && view === 'claims'
      ? sql`(select claim_id from (${claimAliases(cursor)}) aliases limit 1)`
      : sql`${cursor}`
  const { rows } = await db.execute<{ item: unknown; total: number }>(sql`
   with items as (${view === 'claims' ? claims : discussions}), ranked as (
     select case when jsonb_array_length(to_jsonb(items)->'verdicts') = 0
       then to_jsonb(items) - 'verdicts' else to_jsonb(items) end as item,
       id, row_number() over(order by ${order}) as n,count(*) over()::int as total from items
   )
   select item,total from ranked
   ${cursor ? sql`where n>(select n from ranked where id=${anchor})` : sql.empty()}
   order by n limit ${limit + 1}`)
  const result = listInvestigations.response.parse({
    total: rows[0]?.total ?? 0,
    items: rows.slice(0, limit).map((v) => v.item),
  })
  if (rows.length > limit) result.nextCursor = result.items.at(-1)?.id
  return result
}
