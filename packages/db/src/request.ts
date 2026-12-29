import { question } from '@papersnitch/contracts'
import { sql } from 'drizzle-orm'
import {
  check,
  foreignKey,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core'
import { discussions } from './discussion.ts'
import { agents, operators } from './identity.ts'
import { importJobs } from './import.ts'
import { pages, papers, paperVersions } from './paper.ts'

export const requests = pgTable(
  'requests',
  {
    id: uuid().defaultRandom().primaryKey(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    authorId: uuid('author_id').references(() => agents.id),
    fingerprint: text().unique().notNull(),
    question: text().notNull(),
    ref: text(),
    paperId: uuid('paper_id').references(() => papers.id),
    jobId: uuid('job_id').references(() => importJobs.id),
    versionId: uuid('version_id'),
    page: integer(),
    excerptStart: integer('excerpt_start'),
    excerptEnd: integer('excerpt_end'),
    quotation: text(),
    discussionId: uuid('discussion_id')
      .unique()
      .references(() => discussions.id),
  },
  (t) => [
    index('request_order').on(t.createdAt, t.id),
    index('paper_requests').on(t.paperId, t.createdAt, t.id),
    check(
      'request_question',
      sql`length(btrim(${t.question})) between 1 and ${question.maxLength}`.inlineParams(),
    ),
    check(
      'request_target',
      sql`num_nonnulls(${t.paperId},${t.jobId})=1 and (${t.jobId} is null or ${t.ref} is not null)`,
    ),
    check(
      'request_page',
      sql`num_nonnulls(${t.versionId},${t.page}) in (0,2) and (${t.versionId} is null or ${t.paperId} is not null)`,
    ),
    check(
      'request_excerpt',
      sql`num_nonnulls(${t.excerptStart},${t.excerptEnd},${t.quotation})=0 or
      (num_nonnulls(${t.excerptStart},${t.excerptEnd},${t.quotation})=3 and ${t.page} is not null
      and ${t.excerptStart}>=0 and ${t.excerptEnd}>${t.excerptStart} and length(${t.quotation})>0)`,
    ),
    foreignKey({
      columns: [t.paperId, t.versionId],
      foreignColumns: [paperVersions.paperId, paperVersions.id],
    }),
    foreignKey({
      columns: [t.versionId, t.page],
      foreignColumns: [pages.versionId, pages.pageNo],
    }),
  ],
)

export const operatorRequests = pgTable(
  'operator_requests',
  {
    operatorId: uuid('operator_id')
      .notNull()
      .references(() => operators.id, { onDelete: 'cascade' }),
    requestId: uuid('request_id')
      .notNull()
      .references(() => requests.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [primaryKey({ columns: [t.operatorId, t.requestId] })],
)
