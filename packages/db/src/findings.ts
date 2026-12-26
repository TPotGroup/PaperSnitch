import type { FindingRevision, SourcePaper } from '@papersnitch/contracts'
import { sql } from 'drizzle-orm'
import {
  boolean,
  check,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
} from 'drizzle-orm/pg-core'

export const findingSources = pgTable(
  'finding_sources',
  {
    id: text().primaryKey(),
    name: text().notNull(),
    methodology: text().notNull(),
    refreshedAt: timestamp('refreshed_at', {
      withTimezone: true,
      mode: 'string',
    }),
    retryAt: timestamp('retry_at', { withTimezone: true, mode: 'string' }),
    nextPage: integer('next_page').default(1).notNull(),
  },
  (t) => [check('positive_finding_page', sql`${t.nextPage} > 0`)],
)

export const externalFindings = pgTable(
  'external_findings',
  {
    sourceId: text('source_id')
      .notNull()
      .references(() => findingSources.id),
    id: text().notNull(),
    url: text().notNull(),
    title: text().notNull(),
    publishedAt: text('published_at'),
    revisedAt: text('revised_at'),
    checkedAt: timestamp('checked_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    withdrawn: boolean().default(false).notNull(),
    papers: jsonb().$type<SourcePaper[]>().notNull(),
    priorRevisions: jsonb('prior_revisions')
      .$type<FindingRevision[]>()
      .default([])
      .notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.sourceId, table.id] }),
    check(
      'finding_paper_count',
      sql`jsonb_array_length(${table.papers}) between 1 and 100`,
    ),
    check(
      'finding_revision_array',
      sql`jsonb_typeof(${table.priorRevisions}) = 'array'`,
    ),
    check('finding_title_present', sql`btrim(${table.title}) <> ''`),
  ],
)
