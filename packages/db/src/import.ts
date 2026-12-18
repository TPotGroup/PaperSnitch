import {
  importReason,
  importState,
  reference,
  submissionChannel,
  successfulState,
} from '@papersnitch/contracts'
import { sql } from 'drizzle-orm'
import {
  check,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core'
import { createInsertSchema } from 'drizzle-zod'
import { papers } from './paper.ts'

export const savedSearches = pgTable(
  'saved_searches',
  {
    id: uuid().defaultRandom().primaryKey(),
    provider: text().notNull(),
    query: text().notNull(),
    cursorValue: text('cursor_value'),
    batchLimit: integer('batch_limit').notNull(),
    nextRun: timestamp('next_run', { withTimezone: true }),
  },
  (t) => [check('positive_batch', sql`${t.batchLimit}>0`)],
)
export const importJobs = pgTable(
  'import_jobs',
  {
    id: uuid().defaultRandom().primaryKey(),
    channel: text().notNull(),
    normalizedRef: text('normalized_ref').notNull(),
    searchId: uuid('search_id').references(() => savedSearches.id),
    state: text()
      .$type<(typeof importState.options)[number]>()
      .notNull()
      .default('queued'),
    attempts: integer().notNull().default(0),
    nextRun: timestamp('next_run', { withTimezone: true })
      .defaultNow()
      .notNull(),
    leaseUntil: timestamp('lease_until', { withTimezone: true }),
    paperId: uuid('paper_id').references(() => papers.id),
    reason: text().$type<(typeof importReason.options)[number]>(),
    records: jsonb(),
  },
  (t) => [
    check(
      'valid_channel',
      sql`${t.channel} in ${submissionChannel.options}`.inlineParams(),
    ),
    check(
      'valid_state',
      sql`${t.state} in ${importState.options}`.inlineParams(),
    ),
    check(
      'completed_paper',
      sql`${t.state} not in ${successfulState.options} or ${t.paperId} is not null`.inlineParams(),
    ),
    check('nonnegative_attempts', sql`${t.attempts}>=0`),
    check('nonempty_reference', sql`btrim(${t.normalizedRef})<>''`),
    index('available_jobs').on(t.state, t.nextRun),
  ],
)
export const insertImportJob = createInsertSchema(importJobs, {
  channel: submissionChannel,
  normalizedRef: reference,
  reason: importReason.nullish(),
  state: () => importState.optional(),
}).refine(
  (t) =>
    !successfulState.safeParse(t.state).success ||
    typeof t.paperId === 'string',
)
