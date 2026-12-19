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
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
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
    claim: uuid(),
    failures: integer().notNull().default(0),
    hitCount: integer('hit_count'),
    completedAt: timestamp('completed_at', { withTimezone: true }),
  },
  (t) => [
    check('positive_batch', sql`${t.batchLimit}>0`),
    check('nonnegative_failures', sql`${t.failures}>=0`),
    index('due_searches').on(t.nextRun),
  ],
)
export const providerLimits = pgTable('provider_limits', {
  provider: text().primaryKey(),
  availableAt: timestamp('available_at', { withTimezone: true }).notNull(),
})
export const importJobs = pgTable(
  'import_jobs',
  {
    id: uuid().defaultRandom().primaryKey(),
    submittedAt: timestamp('submitted_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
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
    index('recent_imports').on(t.submittedAt, t.id),
    index('available_jobs').on(t.state, t.nextRun),
    uniqueIndex('scheduled_reference')
      .on(t.searchId, t.normalizedRef)
      .where(sql`${t.searchId} is not null`),
  ],
)
export const csvRows = pgTable(
  'csv_rows',
  {
    batchId: uuid('batch_id').notNull(),
    rowNumber: integer('row_number').notNull(),
    jobId: uuid('job_id')
      .unique()
      .references(() => importJobs.id),
  },
  (t) => [
    primaryKey({ columns: [t.batchId, t.rowNumber] }),
    check('positive_row_number', sql`${t.rowNumber}>0`),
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
