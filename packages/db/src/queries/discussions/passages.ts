import { sql } from 'drizzle-orm'

// Search complete pages before clipping. A missing page rules out a negative finding.
function sourceJson(alias: 'p' | 'f' | 't') {
  const row = sql.identifier(alias)
  return sql`coalesce((
    select jsonb_build_object(
      'status',case when hit>0 then 'match' when ${row}.quotation is null then 'unquoted' else 'no-match' end,
      'page',page_no,'text',substr(page_text,start_at,360),
      'startsMidPage',start_at>1,'endsMidPage',length(page_text)>=start_at+360)
    from (
      select page_no,body as page_text,strpos(body,${row}.quotation) as hit,
        strpos(body,${row}.locator) as location,count(*) over () as readable
      from pages
      where version_id=${row}.version_id and page_no between ${row}.first_page and ${row}.last_page
        and body ~ '[^[:space:]]'
    ) candidates
    cross join lateral (select greatest(1,coalesce(nullif(hit,0),location)-48) as start_at) preview
    where hit>0 or ${row}.quotation is null or readable=${row}.last_page-${row}.first_page+1
    order by (hit>0) desc,(location>0) desc,page_no
    limit 1
  ),jsonb_build_object('status','unavailable'))`
}

export const quotedSource = sql`case when p.quotation is null then '{}'::jsonb
    else jsonb_build_object('source',${sourceJson('p')}) end`

export const comparisonSources = sql`jsonb_build_object('from',${sourceJson('f')},'to',${sourceJson('t')})`

export function passageJson(alias: 'p' | 'f' | 't') {
  const row = sql.identifier(alias)
  return sql`jsonb_strip_nulls(jsonb_build_object('versionId',${row}.version_id,'firstPage',${row}.first_page,
    'lastPage',${row}.last_page,'locator',${row}.locator,'quotation',${row}.quotation,
    'review',${row}.review))`
}

export const analysisJson = sql`jsonb_build_object('from',${passageJson('f')},'to',${passageJson('t')},
  'relation',r.relation,'explanation',r.explanation,'sources',${comparisonSources})`
