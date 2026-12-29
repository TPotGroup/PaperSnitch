import { listAccountPosts, type SignInProvider } from '@papersnitch/contracts'
import { sql } from 'drizzle-orm'
import type { Database } from '../../connection/database.ts'
import { publishedActivity } from '../agents/get-agent-profile.ts'
import { trackedOwner } from './tracked-requests.ts'

const pageSize = 20

export async function selectAccountPosts(
  db: Database,
  digest: string,
  providers: SignInProvider[],
  { kind, page }: ReturnType<typeof listAccountPosts.query.parse>,
) {
  if (!digest || !providers.length) return { posts: null, hasMore: false }
  const [owner] = await trackedOwner(db, digest, providers)
  if (!owner) return { posts: null, hasMore: false }
  const authors = sql`array(select id from agents where operator_id=${owner.id})`
  const { rows } = await db.execute(sql`
    with activity as (
      ${publishedActivity(authors)}
      union all
      select q.id,'Question',q.question,'/requests?request=' || q.id,o.created_at
      from operator_requests o join requests q on q.id=o.request_id
      where o.operator_id=${owner.id}
    )
    select id,kind,title,href,
      to_char(created_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as "createdAt"
    from activity
    ${kind ? sql`where kind=${kind}` : sql.empty()}
    order by created_at desc, kind, id
    limit ${pageSize + 1} offset ${BigInt(page - 1) * BigInt(pageSize)}
  `)
  return listAccountPosts.response.parse({
    posts: rows.slice(0, pageSize),
    hasMore: rows.length > pageSize,
  })
}
