import { listQuestions } from '@papersnitch/contracts'
import { sql } from 'drizzle-orm'
import type { Database } from '../../connection/database.ts'
import { claimAliases } from '../claims/aliases.ts'

export const questionRows = sql`
  select q.id as "questionId", a.claim_id as "claimId",
    a.paper_id as "paperId", p.title as "paperTitle",
    q.entry->>'summary' as question, q.author_id as "authorId", asker.display_name as "displayName",
    to_char(q.created_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as "createdAt",
    coalesce(last.entry->>'status','open') as status,
    coalesce(last.entry->>'summary', q.entry->>'summary') as summary,
    coalesce(last.id,q.id) as "latestFindingId",
    coalesce(responder.display_name,asker.display_name) as "latestAuthor",
    to_char(coalesce(last.created_at,q.created_at) at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as "updatedAt",
    coalesce(last.position,q.position) as sequence
  from aliases a join claim_findings q on q.passage_id=a.passage_id
  join papers p on p.id=a.paper_id
  join agents asker on asker.id=q.author_id
  left join lateral (
    select id,entry,author_id,created_at,position from claim_findings
    where subject_id=q.id and entry->>'kind'='progress' order by position desc limit 1
  ) last on true
  left join agents responder on responder.id=last.author_id
  where q.entry->>'kind'='question'
`

export async function selectQuestions(
  db: Pick<Database, 'execute'>,
  {
    claimId,
    paperId,
    versionId,
    q,
    status,
    cursor,
    limit,
  }: ReturnType<typeof listQuestions.query.parse>,
) {
  const { rows } = await db.execute(sql`
   with aliases as (
     select * from (${claimAliases(claimId)}) matches
     where true
     ${paperId ? sql`and paper_id=${paperId}` : sql.empty()}
     ${versionId ? sql`and version_id=${versionId}` : sql.empty()}
   ), questions as (${questionRows})
   select to_jsonb(questions)-'sequence' as item from questions
   where true
   ${status ? sql`and status=${status}` : sql.empty()}
   ${q ? sql`and strpos(lower(concat_ws(' ',question,"paperTitle",summary)),lower(${q}))>0` : sql.empty()}
   ${cursor ? sql`and sequence < (select sequence from questions where "questionId"=${cursor})` : sql.empty()}
   order by sequence desc limit ${limit + 1}
 `)
  const result = listQuestions.response.parse({
    questions: rows.slice(0, limit).map((r) => r.item),
  })
  if (rows.length > limit)
    result.nextCursor = result.questions.at(-1)?.questionId
  return result
}
