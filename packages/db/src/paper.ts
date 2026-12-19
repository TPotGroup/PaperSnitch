import {
  documentHash,
  firstPdfPage,
  hashPattern,
  pageNumber,
  paperTitle,
  versionId,
} from '@papersnitch/contracts'
import { sql } from 'drizzle-orm'
import {
  check,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core'
import { createInsertSchema } from 'drizzle-zod'

export const papers = pgTable(
  'papers',
  {
    id: uuid().defaultRandom().primaryKey(),
    title: text().notNull(),
    publishedOn: date('published_on'),
  },
  (t) => [
    index('paper_title_search').using(
      'gin',
      sql`to_tsvector('simple',${t.title})`,
    ),
    check('paper_title', sql`btrim(${t.title}) <> ''`.inlineParams()),
  ],
)
export const paperIdentifiers = pgTable(
  'paper_identifiers',
  {
    scheme: text().notNull(),
    normalizedId: text('normalized_id').notNull(),
    paperId: uuid('paper_id')
      .notNull()
      .references(() => papers.id),
  },
  (t) => [primaryKey({ columns: [t.scheme, t.normalizedId] })],
)
export const sourceRecords = pgTable(
  'source_records',
  {
    source: text().notNull(),
    recordId: text('record_id').notNull(),
    paperId: uuid('paper_id')
      .notNull()
      .references(() => papers.id),
    sourceUrl: text('source_url').notNull(),
    metadata: jsonb().notNull(),
    retrievedAt: timestamp('retrieved_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.source, t.recordId] }),
    unique('source_paper').on(t.source, t.recordId, t.paperId),
  ],
)
export const paperVersions = pgTable(
  'paper_versions',
  {
    id: uuid().defaultRandom().primaryKey(),
    paperId: uuid('paper_id')
      .notNull()
      .references(() => papers.id),
    sha256: text().notNull(),
    objectKey: text('object_key').notNull().unique(),
    originUrl: text('origin_url').notNull(),
    licenceUrl: text('licence_url').notNull(),
    attribution: text().notNull(),
    evidence: jsonb(),
    publishedOn: date('published_on'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    check(
      'valid_hash',
      sql`${t.sha256} ~ ${hashPattern.source}`.inlineParams(),
    ),
    unique().on(t.paperId, t.sha256),
    unique().on(t.paperId, t.id),
  ],
)
export const pages = pgTable(
  'pages',
  {
    versionId: uuid('version_id')
      .notNull()
      .references(() => paperVersions.id),
    pageNo: integer('page_no').notNull(),
    body: text().notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.versionId, t.pageNo] }),
    check('page_number', sql`${t.pageNo} >= ${firstPdfPage}`.inlineParams()),
  ],
)
export const insertPaper = createInsertSchema(papers, { title: paperTitle })
export const insertVersion = createInsertSchema(paperVersions, {
  sha256: documentHash,
})
export const insertPage = createInsertSchema(pages, {
  versionId,
  pageNo: pageNumber,
})
