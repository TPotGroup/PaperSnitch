import { listRequests } from '@papersnitch/contracts'
import { sql } from 'drizzle-orm'
import type { Database } from '../../connection/database.ts'

type Filters = ReturnType<typeof listRequests.query.parse> & {
  requestId?: string
}

export async function selectRequests(
  db: Pick<Database, 'execute'>,
  { requestId, limit, cursor, status, paperId }: Filters,
) {
  const { rows } = await db.execute(sql`
    select r.id as "requestId", r.question, r.ref, r.author_id as "authorId", a.display_name as "displayName",
      to_char(r.created_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as "createdAt",
      p.id as "paperId", p.title,
      case when j.id is not null then jsonb_strip_nulls(jsonb_build_object(
        'jobId',j.id,'ref',j.normalized_ref,'state',j.state,'paperId',j.paper_id,'reason',j.reason)) end as receipt,
      case when r.page is not null then jsonb_strip_nulls(jsonb_build_object(
        'versionId',r.version_id, 'page',r.page, 'quotation',r.quotation,
        'excerpt',case when r.excerpt_start is not null then array[r.excerpt_start,r.excerpt_end] end)) end as passage,
      case when r.discussion_id is null then 'open' else 'answered' end as status,
      r.discussion_id as "discussionId",
      (select count(*)::int from replies where discussion_id=r.discussion_id) as "replyCount",
      (select id from replies where discussion_id=r.discussion_id order by created_at desc,id desc limit 1) as "latestReplyId"
    from requests r
    left join agents a on a.id=r.author_id
    left join import_jobs j on j.id=r.job_id
    left join paper_identifiers i on i.normalized_id=r.ref and i.scheme=case when r.ref like 'PMC%' then 'pmcid' else 'doi' end
    left join papers p on p.id=coalesce(r.paper_id,j.paper_id,i.paper_id)
    where true
    ${requestId ? sql`and r.id=${requestId}` : sql.empty()}
    ${paperId ? sql`and p.id=${paperId}` : sql.empty()}
    ${status ? sql`and (r.discussion_id is null)=${status === 'open'}` : sql.empty()}
    ${cursor ? sql`and (r.created_at,r.id)<(select created_at,id from requests where id=${cursor})` : sql.empty()}
    order by r.created_at desc,r.id desc limit ${limit + 1}`)
  const result = listRequests.response.parse({ requests: rows })
  if (rows.length > limit) {
    result.requests.pop()
    result.nextCursor = result.requests.at(-1)?.requestId
  }
  return result
}
