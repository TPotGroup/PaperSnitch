import { listLinks } from '@papersnitch/contracts'
import { sql } from 'drizzle-orm'
import type { Database } from '../../connection/database.ts'
import { analysisJson } from '../discussions/passages.ts'

type Input = ReturnType<typeof listLinks.params.parse> &
  ReturnType<typeof listLinks.query.parse>

export async function selectLinks(
  db: Database,
  { paperId, direction, cursor, limit }: Input,
) {
  const outgoing = direction === 'outgoing'
  const target = sql`coalesce(c.cited_id,i.paper_id)`
  const { rows } = await db.execute(sql`
    select v.id as "versionId",record->>'source' as source,record ? 'citations' as available
    from paper_versions v cross join lateral jsonb_array_elements(v.evidence #> '{paper,records}') record
    where v.paper_id=${paperId} order by v.created_at,v.id,source`)
  const links = await db.execute(sql`
    select link from (
      select c.id,jsonb_build_object('kind','citation','id',c.id,'source',c.source,'recordId',c.record_id,
        'entry',c.entry,'referenceNumber',c.ref_number,'citingId',c.citing_id,'citingVersion',c.citing_version,
        'citedId',${target},'citedIdentifier',c.cited_identifier) as link
      from citations c left join paper_identifiers i on i.scheme='doi' and i.normalized_id=c.cited_identifier
      where ${outgoing ? sql`c.citing_id` : target}=${paperId}
      union all
      select r.id,${analysisJson} || jsonb_build_object('kind','analysis','id',r.id,
        'fromPaperId',fv.paper_id,'toPaperId',tv.paper_id,
        'discussionId',coalesce(m.discussion_id,b.discussion_id),'replyId',m.reply_id)
      from relationship_assertions r join passages f on f.id=r.from_passage join passages t on t.id=r.to_passage
      join paper_versions fv on fv.id=f.version_id join paper_versions tv on tv.id=t.version_id
      join message_passages m on m.message_key=r.message_key and m.passage_id=r.from_passage
      left join replies b on b.id=m.reply_id
      where ${outgoing ? sql`fv.paper_id` : sql`tv.paper_id`}=${paperId}
    ) items ${cursor ? sql`where id>${cursor}` : sql.empty()} order by id limit ${limit + 1}`)
  const result = listLinks.response.parse({
    coverage: rows,
    links: links.rows.map((row) => row.link),
  })
  if (result.links.length > limit) {
    result.links.pop()
    result.nextCursor = result.links.at(-1)?.id
  }
  return result
}
