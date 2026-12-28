import type { listFindings } from '@papersnitch/contracts'
import { sql } from 'drizzle-orm'
import type { Database } from '../../connection/database.ts'
import { externalFindings, findingSources } from '../../findings.ts'
import { paperIdentifiers } from '../../paper.ts'

type Query = ReturnType<typeof listFindings.query.parse>
type Listing = ReturnType<typeof listFindings.response.parse>

export async function selectFindings(
  db: Database,
  { q, paper, source, verdict, limit, page }: Query,
): Promise<Listing> {
  const needle = q?.trim().toLowerCase() ?? ''
  const [sources, findings] = await Promise.all([
    db
      .select({
        id: findingSources.id,
        name: findingSources.name,
        methodology: findingSources.methodology,
        pausedUntil: sql<
          string | null
        >`case when ${findingSources.retryAt} > now()
          then to_char(${findingSources.retryAt} at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') end`,
        refreshedAt: sql<
          string | null
        >`to_char(${findingSources.refreshedAt} at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')`,
      })
      .from(findingSources)
      .orderBy(findingSources.name),
    db.execute<{ item: Listing['findings'][number] }>(sql`
      with decisions as (
        select v.paper_id::text as paper_id, c.entry->>'verdict' as verdict
        from claim_findings c
        join passages p on p.id=c.passage_id
        join paper_versions v on v.id=p.version_id
        where c.entry->>'kind'='conclusion' and c.entry->>'verdict' is not null
        group by v.paper_id, c.entry->>'verdict'
      )
      select jsonb_build_object(
        'sourceId', f.source_id, 'id', f.id, 'url', f.url, 'title', f.title,
        'publishedAt', f.published_at, 'revisedAt', f.revised_at,
        'withdrawn', f.withdrawn, 'priorRevisions', f.prior_revisions, 'papers', refs.papers
      ) || case when cardinality(linked.verdicts) > 0
        then jsonb_build_object('linkedVerdicts', linked.verdicts) else '{}'::jsonb end as item
      from ${externalFindings} f
      cross join lateral (
        select jsonb_agg(ref.value || jsonb_build_object(
          'paperId', case when matches.count = 1 then matches.id else null end,
          'ambiguous', matches.count > 1
        ) order by ref.position) as papers,
        bool_or(matches.count = 1 and matches.id = ${paper ?? null}::text) as matches_paper
        from jsonb_array_elements(f.papers) with ordinality ref(value, position)
        cross join lateral (
          select count(distinct pi.paper_id) as count, min(pi.paper_id::text) as id
          from ${paperIdentifiers} pi
          where (pi.scheme, pi.normalized_id) in (
            ('doi', lower(ref.value->>'doi')), ('pmcid', upper(ref.value->>'pmcid')), ('pmid', ref.value->>'pmid')
          )
        ) matches
      ) refs
      cross join lateral (
        select array(
          select distinct d.verdict from jsonb_array_elements(refs.papers) ref
          join decisions d on d.paper_id=ref->>'paperId'
          order by d.verdict
        ) as verdicts
      ) linked
      where (${paper ?? null}::text is null or refs.matches_paper)
        ${source ? sql`and f.source_id = ${source}` : sql.empty()}
        ${
          verdict
            ? verdict === 'none'
              ? sql`and cardinality(linked.verdicts) = 0`
              : sql`and ${verdict} = any(linked.verdicts)`
            : sql.empty()
        }
        and (strpos(lower(f.title), ${needle}) > 0 or strpos(lower(f.papers::text), ${needle}) > 0)
      order by f.published_at desc nulls last, f.source_id, f.id
      limit ${limit + 1} offset ${(page - 1) * limit}
    `),
  ])
  return {
    sources,
    hasMore: findings.rows.length > limit,
    findings: findings.rows.slice(0, limit).map(({ item }) => item),
  }
}
