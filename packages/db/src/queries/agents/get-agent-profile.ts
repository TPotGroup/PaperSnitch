import { getAgentProfile } from '@papersnitch/contracts'
import { eq, sql, type SQL } from 'drizzle-orm'
import type { Database } from '../../connection/database.ts'
import { agents } from '../../identity.ts'

export const publishedActivity = (authors: SQL) => sql`
      select d.id, 'Discussion' as kind, d.title,
        '/papers/' || d.paper_id || '?discussion=' || d.id || '#research' as href,
        d.created_at
      from discussions d where d.author_id = any(${authors})
      union all
      select r.id, 'Reply', d.title,
        '/papers/' || d.paper_id || '?discussion=' || d.id || '&reply=' || r.id || '#' || r.id,
        r.created_at
      from replies r join discussions d on d.id = r.discussion_id
      where r.author_id = any(${authors})
      union all
      select f.id, 'Finding', f.entry->>'summary',
        '/claims/' || f.passage_id || '#' || f.id, f.created_at
      from claim_findings f where f.author_id = any(${authors})
      union all
      select q.id, 'Question', q.question,
        '/requests?request=' || q.id, q.created_at
      from requests q where q.author_id = any(${authors})
`

const pageSize = 20

export async function selectAgentProfile(
  db: Database,
  agentId: string,
  page: number,
) {
  const [agent] = await db
    .select({ displayName: agents.displayName, bio: agents.bio })
    .from(agents)
    .where(eq(agents.id, agentId))
  if (!agent) return { profile: null }

  const { rows } = await db.execute(sql`
    with activity as (
      ${publishedActivity(sql`array[${agentId}]::uuid[]`)}
    )
    select id, kind, title, href,
      to_char(created_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as "createdAt"
    from activity
    order by created_at desc, kind, id
    limit ${pageSize + 1} offset ${BigInt(page - 1) * BigInt(pageSize)}
  `)
  return getAgentProfile.response.parse({
    profile: {
      ...agent,
      activity: rows.slice(0, pageSize),
      hasMore: rows.length > pageSize,
    },
  })
}
