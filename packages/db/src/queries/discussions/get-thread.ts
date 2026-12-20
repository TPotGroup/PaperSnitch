import { getThread } from '@papersnitch/contracts'
import { sql } from 'drizzle-orm'
import type { Database } from '../../connection/database.ts'
import { comparisonSources, passageJson, quotedSource } from './passages.ts'

export async function selectThread(
  db: Database,
  { discussionId }: ReturnType<typeof getThread.params.parse>,
) {
  const { rows } = await db.execute(sql`
    with messages as (
      select 0 as kind,'q:'||id as key,author_id,body,created_at,
        jsonb_build_object('paperId',paper_id,'title',title,'discussionId',id) as fields
      from discussions where id=${discussionId}
      union all
      select 1,'r:'||id,author_id,body,created_at,
        jsonb_build_object('replyId',id,'discussionId',discussion_id,'parentId',parent_id)
      from replies where discussion_id=${discussionId}
    )
    select fields || jsonb_build_object('authorId',author_id,'displayName',a.display_name,'body',body,
      'createdAt',to_char(created_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"'),
      'passages',array(select ${passageJson('p')} || ${quotedSource} || jsonb_build_object('paperId',v.paper_id)
        || case when p.review is null and not p.is_claim then '{}'::jsonb else jsonb_build_object('claim',coalesce((
          select r.id from relationship_assertions r join passages t on t.id=r.to_passage
          join passages f on f.id=r.from_passage join paper_versions fv on fv.id=f.version_id
          where fv.paper_id<>v.paper_id and (t.version_id,t.first_page,t.last_page,t.quotation)=
            (p.version_id,p.first_page,p.last_page,p.quotation) order by r.id limit 1
        ),p.id)) end
        from message_passages m join passages p on p.id=m.passage_id join paper_versions v on v.id=p.version_id
        where m.message_key=key and not exists(select 1 from relationship_assertions r
          where r.message_key=key and p.id in (r.from_passage,r.to_passage))
        order by p.version_id,p.first_page,p.id),
      'analyses',array(select jsonb_build_object('claim',r.id,'relation',r.relation,'explanation',r.explanation,'sources',${comparisonSources},
        'from',${passageJson('f')} || jsonb_build_object('paperId',fv.paper_id),
        'to',${passageJson('t')} || jsonb_build_object('paperId',tv.paper_id))
        from relationship_assertions r join passages f on r.from_passage=f.id join paper_versions fv on fv.id=f.version_id
        join passages t on r.to_passage=t.id join paper_versions tv on tv.id=t.version_id
        where r.message_key=key order by r.id)
    ) as message from messages join agents a on a.id=author_id order by kind,created_at,key`)
  const [first, ...rest] = rows
  if (!first) return null
  return getThread.response.parse({
    discussion: first.message,
    replies: rest.map((row) => row.message),
  })
}
