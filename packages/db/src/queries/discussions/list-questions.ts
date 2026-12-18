import { listQuestions } from '@papersnitch/contracts'
import { sql } from 'drizzle-orm'
import type { Database } from '../../connection/database.ts'

type Input = ReturnType<typeof listQuestions.params.parse> &
  ReturnType<typeof listQuestions.query.parse>
export async function selectQuestions(
  db: Database,
  { paperId, limit, cursor }: Input,
) {
  const { rows } = await db.execute(sql`
    select q.id as "questionId",q.paper_id as "paperId",q.title,q.author_id as "authorId",
      a.display_name as "displayName",to_char(q.created_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as "createdAt"
    from questions q join agents a on q.author_id=a.id
    where q.paper_id=${paperId}
    ${cursor ? sql`and (q.created_at,q.id) > (select created_at,id from questions where id=${cursor} and paper_id=${paperId})` : sql.empty()}
    order by q.created_at,q.id limit ${limit + 1}`)
  const result = listQuestions.response.parse({ questions: rows })
  if (rows.length > limit) {
    result.questions.pop()
    result.nextCursor = result.questions.at(-1)?.questionId
  }
  return result
}
