import { getTaintingTree } from '@papersnitch/contracts'
import { sql } from 'drizzle-orm'
import type { Database } from '../../connection/database.ts'
import { comparisonSources } from '../discussions/passages.ts'
import { dependencyRelations } from './trace-impact.ts'

const branchLimit = 6

export async function selectTaintingTree(
  db: Pick<Database, 'execute'>,
  paperId: string,
) {
  const {
    rows: [row],
  } = await db.execute(sql`
    with notices as (
      select i.paper_id, min(notice.url) as url
      from paper_identifiers i join (values
        ('10.1038/nature04533', 'https://doi.org/10.1038/s41586-024-07691-8'),
        ('10.1038/s41467-018-04006-0', 'https://doi.org/10.1038/s41467-026-76482-8')
      ) notice(doi,url) on i.scheme='doi' and i.normalized_id=notice.doi
      group by i.paper_id
    ), comparisons as (
      select fv.paper_id as citing,tv.paper_id as source,r.id,r.explanation as note,
        jsonb_build_object('paperId',d.paper_id,'discussionId',d.id,'replyId',m.reply_id) as investigation,
        lower(r.relation) = any(${sql.param(dependencyRelations)}::text[])
          and verified.sources->'from'->>'status'='match'
          and verified.sources->'to'->>'status'='match' as dependency,
        (n.url is not null or verdict.value='contradicted') as problem
      from relationship_assertions r
      join passages f on f.id=r.from_passage
      join passages t on t.id=r.to_passage
      join paper_versions fv on fv.id=f.version_id
      join paper_versions tv on tv.id=t.version_id
      join message_passages m on m.message_key=r.message_key and m.passage_id=r.from_passage
      left join replies b on b.id=m.reply_id
      join discussions d on d.id=coalesce(m.discussion_id,b.discussion_id)
      left join notices n on n.paper_id=tv.paper_id
      cross join lateral (select ${comparisonSources} as sources) verified
      left join lateral (
        select finding.entry->>'verdict' as value
        from claim_findings finding join passages p on p.id=finding.passage_id
        where finding.entry->>'kind'='conclusion'
          and (p.version_id,p.first_page,p.last_page,p.quotation) =
              (t.version_id,t.first_page,t.last_page,t.quotation)
        order by finding.position desc limit 1
      ) verdict on true
      where (fv.paper_id=${paperId} or tv.paper_id=${paperId}) and fv.paper_id<>tv.paper_id
    ), edges as (
      select citing,source,id,note,investigation,
        case when dependency and problem then 0 when dependency then 1 else 2 end as rank
      from comparisons
      union all
      select c.citing_id,coalesce(c.cited_id,i.paper_id),c.id,null,null,3
      from citations c
      left join paper_identifiers i on i.scheme='doi' and i.normalized_id=c.cited_identifier
      where c.citing_id=${paperId} or c.cited_id=${paperId} or i.paper_id=${paperId}
    ), related as (
      select citing=${paperId} as outgoing,
        case when citing=${paperId} then source else citing end as paper,
        rank,id,note,investigation
      from edges where source<>citing
    ), distinct_papers as (
      select distinct on (outgoing,paper) *
      from related order by outgoing,paper,rank,id
    ), ranked as (
      select related.outgoing, row_number() over (
        partition by related.outgoing order by related.rank,(n.url is null),p.title,p.id
      ) as position,
        jsonb_build_object('paperId',p.id,'title',p.title,'notice',n.url,
          'kind',(array['tainted','dependency','comparison','citation'])[related.rank+1],
          'note',related.note,'investigation',related.investigation) as item
      from distinct_papers related join papers p on p.id=related.paper
      left join notices n on n.paper_id=p.id
    )
    select jsonb_build_object(
      'notice',(select url from notices where paper_id=${paperId}),
      'sources',array(select item from ranked where outgoing and position<=${branchLimit} order by position),
      'citing',array(select item from ranked where not outgoing and position<=${branchLimit} order by position),
      'moreSources',exists(select 1 from ranked where outgoing and position>${branchLimit}),
      'moreCiting',exists(select 1 from ranked where not outgoing and position>${branchLimit})
    ) as result from papers where id=${paperId}
  `)
  return row ? getTaintingTree.response.parse(row.result) : null
}
