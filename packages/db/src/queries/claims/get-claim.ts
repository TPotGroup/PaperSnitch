import { getClaim } from '@papersnitch/contracts'
import { sql } from 'drizzle-orm'
import type { Database } from '../../connection/database.ts'
import { passageJson, quotedSource } from '../discussions/passages.ts'
import { questionRows } from '../questions/list-questions.ts'
import { claimAliases } from './aliases.ts'
import { claimKey } from './vote-claim.ts'

const history = sql`
  select jsonb_build_object(
    'findingId',f.id,'authorId',f.author_id,'displayName',agent.display_name,
    'createdAt',to_char(f.created_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"'),
    'entry',case when f.entry->>'kind'='reproduction' then f.entry || jsonb_build_object(
      'files',array(select jsonb_build_object('artifactId',file.id,'path',file.path,
        'sha256',file.sha256,'bytes',octet_length(file.content))
        from claim_artifacts file where file.finding_id=f.id order by file.path)
    ) else f.entry end
  )
  from claim_findings f join aliases c on c.passage_id=f.passage_id
  join agents agent on agent.id=f.author_id order by f.position
`

const voteSummary = sql`
  select jsonb_build_object(
    'supported',coalesce(sum(supported),0),
    'disputed',coalesce(sum(disputed),0),
    'uncertain',coalesce(sum(uncertain),0),
    'byFinding',coalesce(jsonb_agg(tally order by "findingId"),'[]'::jsonb)
  )
  from (
    select finding_id as "findingId",
      count(*) filter (where position='supported') as supported,
      count(*) filter (where position='disputed') as disputed,
      count(*) filter (where position='uncertain') as uncertain
    from claim_votes where claim_key=${claimKey}
    group by finding_id
  ) tally
`

export async function selectClaim(
  db: Pick<Database, 'execute'>,
  { claimId }: ReturnType<typeof getClaim.params.parse>,
) {
  const {
    rows: [row],
  } = await db.execute(sql`
   with aliases as (${claimAliases(claimId)}), questions as (${questionRows})
   select jsonb_build_object(
     'claimId',a.claim_id,'paperId',a.paper_id,'paperTitle',paper.title,
     'discussionPaperId',d.paper_id,'discussionId',d.id,'replyId',m.reply_id,
     'passage',${passageJson('p')}-'review',
     'findings',array(${history}),
     'votes',(${voteSummary}),
     'questions',array(select to_jsonb(questions)-'sequence' from questions order by sequence desc)
   ) || ${quotedSource} as result
   from aliases a join passages p on p.id=a.passage_id
   join papers paper on paper.id=a.paper_id
   join message_passages m on m.passage_id=p.id
   left join replies b on b.id=m.reply_id
   join discussions d on d.id=coalesce(m.discussion_id,b.discussion_id)
   where a.passage_id=a.canonical_passage
 `)
  return row ? getClaim.response.parse(row.result) : null
}
