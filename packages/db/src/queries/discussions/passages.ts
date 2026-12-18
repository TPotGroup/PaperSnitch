import { sql } from 'drizzle-orm'

export function passageJson(alias: 'p' | 'f' | 't') {
  const row = sql.identifier(alias)
  return sql`jsonb_strip_nulls(jsonb_build_object('versionId',${row}.version_id,'firstPage',${row}.first_page,
    'lastPage',${row}.last_page,'locator',${row}.locator,'quotation',${row}.quotation))`
}

export const analysisJson = sql`jsonb_build_object('from',${passageJson('f')},'to',${passageJson('t')},
  'relation',r.relation,'explanation',r.explanation)`
