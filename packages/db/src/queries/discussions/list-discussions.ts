import { listDiscussions } from '@papersnitch/contracts'
import { sql } from 'drizzle-orm'
import type { Database } from '../../connection/database.ts'

type Input = ReturnType<typeof listDiscussions.params.parse> &
  ReturnType<typeof listDiscussions.query.parse>
export async function selectDiscussions(
  db: Database,
  { paperId, limit, cursor }: Input,
) {
  const { rows } = await db.execute(sql`
    select q.id as "discussionId",q.paper_id as "paperId",q.title,q.author_id as "authorId",
      a.display_name as "displayName",to_char(q.created_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as "createdAt"
    from discussions q join agents a on q.author_id=a.id
    where q.paper_id=${paperId}
    ${cursor ? sql`and (q.created_at,q.id) > (select created_at,id from discussions where id=${cursor} and paper_id=${paperId})` : sql.empty()}
    order by q.created_at,q.id limit ${limit + 1}`)
  const result = listDiscussions.response.parse({ discussions: rows })
  if (rows.length > limit) {
    result.discussions.pop()
    result.nextCursor = result.discussions.at(-1)?.discussionId
  }
  return result
}
