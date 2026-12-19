import { listLinks } from '@papersnitch/contracts'
import { sql } from 'drizzle-orm'
import type { Database } from '../../connection/database.ts'
import { analysisJson } from '../discussions/passages.ts'
import { traceImpact } from './trace-impact.ts'

type Input = ReturnType<typeof listLinks.params.parse> &
  ReturnType<typeof listLinks.query.parse>

const analysis = sql`${analysisJson} || jsonb_build_object('kind','analysis','id',r.id,
        'fromPaperId',fv.paper_id,'toPaperId',tv.paper_id,'discussionPaperId',d.paper_id,
        'discussionId',d.id,'replyId',m.reply_id)`
const assertions = sql`from relationship_assertions r
      join passages f on f.id=r.from_passage join passages t on t.id=r.to_passage
      join paper_versions fv on fv.id=f.version_id join paper_versions tv on tv.id=t.version_id
      join message_passages m on m.message_key=r.message_key and m.passage_id=r.from_passage
      left join replies b on b.id=m.reply_id
      join discussions d on d.id=coalesce(m.discussion_id,b.discussion_id)`

export async function selectLinks(db: Database, input: Input) {
  const { paperId, direction, cursor, limit, view } = input
  if (view === 'impact') return traceImpact(db, input, analysis, assertions)
  const outgoing = direction === 'outgoing'
  const target = sql`coalesce(c.cited_id,i.paper_id)`
  const { rows } = await db.execute(sql`
    select v.id as "versionId",record->>'source' as source,record ? 'citations' as available
    from paper_versions v cross join lateral jsonb_array_elements(v.evidence #> '{paper,records}') record
    where v.paper_id=${paperId} order by v.created_at,v.id,source`)
  const items = sql`
      select c.id,${outgoing ? target : sql`c.citing_id`} as related,
        ${outgoing ? sql`null::uuid` : sql`c.citing_version`} as version,
        jsonb_build_object('kind','citation','id',c.id,'source',c.source,'recordId',c.record_id,
        'entry',c.entry,'referenceNumber',c.ref_number,'citingId',c.citing_id,'citingVersion',c.citing_version,
        'citedId',${target},'citedIdentifier',c.cited_identifier) as link
      from citations c left join paper_identifiers i on i.scheme='doi' and i.normalized_id=c.cited_identifier
      where ${outgoing ? sql`c.citing_id` : target}=${paperId}
        ${view === 'library' ? sql`and ${target} is not null` : sql.empty()}
      union all
      select r.id,null,null,${analysis}
      ${assertions}
      where ${outgoing ? sql`fv.paper_id` : sql`tv.paper_id`}=${paperId}`
  if (view) {
    // Order each resolved paper by its first record. Keep each unresolved
    // entry and agent analysis in its own row.
    const { rows: groups } = await db.execute<{
      id: string
      first: number
      total: number
      sources: number
      self: number
      records: unknown[]
      paper: unknown
    }>(sql`
      with items as (${items}), grouped as (
        select min(id::text)::uuid as id, related,
          array_agg(version) as versions,
          jsonb_agg(link order by id) as records
        from items group by related, case when related is null then id end
      ), numbered as (
        select *, (row_number() over (order by id))::int as first,
          (count(*) filter(where related<>${paperId}) over ())::int as total,
          coalesce(sum(jsonb_array_length(records)) filter(where related<>${paperId}) over (),0)::int as sources,
          coalesce(sum(jsonb_array_length(records)) filter(where related=${paperId}) over (),0)::int as self
        from grouped
      )
      select g.id, g.first, g.total, g.sources, g.self, g.records, detail.paper
      from numbered g
      left join lateral (
        select jsonb_build_object('paperId',p.id,'versionId',v.id,
          'title',coalesce(v.evidence #>> '{paper,title}', p.title),
          'authors',coalesce(v.evidence #> '{paper,authors}', '[]'),
          'year',coalesce(substring(v.evidence #>> '{paper,published}' from '^[0-9]{4}')::int, extract(year from p.published_on)::int)
        ) as paper
        from papers p join paper_versions v on v.paper_id=p.id
        where p.id=g.related and p.id<>${paperId}
        order by (v.id=any(g.versions)) desc nulls last, v.created_at desc, v.id desc limit 1
      ) detail on true
      ${cursor ? sql`where g.id>${cursor}` : sql.empty()}
      order by g.id limit ${limit + 1}`)
    const page = groups.slice(0, limit)
    const first = page[0]?.first ?? 1
    return listLinks.response.parse({
      coverage: rows,
      groups: {
        page: Math.floor((first - 1) / limit) + 1,
        first,
        totalPapers: page[0]?.total ?? 0,
        sourceRecords: page[0]?.sources ?? 0,
        selfReferences: page[0]?.self ?? 0,
        papers: page.flatMap(({ paper }) => (paper ? [paper] : [])),
      },
      links: page.flatMap(({ records }) => records),
      nextCursor: groups.length > limit ? page.at(-1)?.id : undefined,
    })
  }
  const links = await db.execute(sql`
    select link from (${items}) items ${cursor ? sql`where id>${cursor}` : sql.empty()} order by id limit ${limit + 1}`)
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
