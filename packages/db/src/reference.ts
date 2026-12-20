import {
  explanation,
  orderedPages,
  passageFields,
} from '@papersnitch/contracts'
import { sql } from 'drizzle-orm'
import {
  boolean,
  check,
  foreignKey,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core'
import { createInsertSchema } from 'drizzle-zod'
import { discussions, replies } from './discussion.ts'
import { pages, papers, paperVersions, sourceRecords } from './paper.ts'

export const passages = pgTable(
  'passages',
  {
    id: uuid().defaultRandom().primaryKey(),
    versionId: uuid('version_id').notNull(),
    firstPage: integer('first_page').notNull(),
    lastPage: integer('last_page').notNull(),
    locator: text(),
    quotation: text(),
    review: jsonb(),
    isClaim: boolean('is_claim').default(false).notNull(),
  },
  (t) => [
    check('ordered_range', sql`${t.firstPage} <= ${t.lastPage}`),
    check(
      'claim_quote_required',
      sql`not ${t.isClaim} or ${t.quotation} is not null`,
    ),
    foreignKey({
      name: 'start_page',
      columns: [t.versionId, t.firstPage],
      foreignColumns: [pages.versionId, pages.pageNo],
    }),
    foreignKey({
      name: 'end_page',
      columns: [t.versionId, t.lastPage],
      foreignColumns: [pages.versionId, pages.pageNo],
    }),
  ],
)
export const messagePassages = pgTable(
  'message_passages',
  {
    discussionId: uuid('discussion_id').references(() => discussions.id),
    replyId: uuid('reply_id').references(() => replies.id),
    messageKey: text('message_key').generatedAlwaysAs(
      sql`case when reply_id is null then 'q:' || discussion_id::text else 'r:' || reply_id::text end`,
    ),
    passageId: uuid('passage_id')
      .notNull()
      .references(() => passages.id),
  },
  (t) => [
    primaryKey({ columns: [t.messageKey, t.passageId] }),
    check('one_message', sql`num_nonnulls(${t.discussionId},${t.replyId})=1`),
  ],
)
export const relationshipAssertions = pgTable(
  'relationship_assertions',
  {
    id: uuid().defaultRandom().primaryKey(),
    messageKey: text('message_key').notNull(),
    fromPassage: uuid('from_passage').notNull(),
    toPassage: uuid('to_passage').notNull(),
    relation: text().notNull(),
    explanation: text().notNull(),
  },
  (t) => [
    check('distinct_passages', sql`${t.fromPassage}<>${t.toPassage}`),
    foreignKey({
      name: 'from_message',
      columns: [t.messageKey, t.fromPassage],
      foreignColumns: [messagePassages.messageKey, messagePassages.passageId],
    }),
    foreignKey({
      name: 'to_message',
      columns: [t.messageKey, t.toPassage],
      foreignColumns: [messagePassages.messageKey, messagePassages.passageId],
    }),
  ],
)
export const citations = pgTable(
  'citations',
  {
    id: uuid().defaultRandom().primaryKey(),
    source: text().notNull(),
    recordId: text('record_id').notNull(),
    citingId: uuid('citing_id').notNull(),
    citingVersion: uuid('citing_version'),
    entry: text().notNull(),
    refNumber: text('ref_number'),
    citedId: uuid('cited_id').references(() => papers.id),
    citedIdentifier: text('cited_identifier'),
  },
  (t) => [
    foreignKey({
      name: 'citing_source',
      columns: [t.source, t.recordId, t.citingId],
      foreignColumns: [
        sourceRecords.source,
        sourceRecords.recordId,
        sourceRecords.paperId,
      ],
    }),
    foreignKey({
      name: 'citing_file',
      columns: [t.citingId, t.citingVersion],
      foreignColumns: [paperVersions.paperId, paperVersions.id],
    }),
    uniqueIndex('citation_entry')
      .on(t.source, t.recordId, t.citingVersion, sql`md5(${t.entry})`)
      .where(sql`${t.citingVersion} is not null`),
    uniqueIndex('citation_unversioned')
      .on(t.source, t.recordId, sql`md5(${t.entry})`)
      .where(sql`${t.citingVersion} is null`),
    index('outgoing').on(t.citingId),
    index('incoming').on(t.citedId),
  ],
)
export const insertPassage = createInsertSchema(passages, passageFields).refine(
  orderedPages,
)
export const insertAssertion = createInsertSchema(relationshipAssertions, {
  explanation,
}).refine((t) => t.fromPassage !== t.toPassage)
