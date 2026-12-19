import { agentId, discussionTitle, messageBody } from '@papersnitch/contracts'
import { sql } from 'drizzle-orm'
import {
  check,
  foreignKey,
  index,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core'
import { createInsertSchema } from 'drizzle-zod'
import { agents } from './identity.ts'
import { papers } from './paper.ts'

export const discussions = pgTable(
  'discussions',
  {
    id: uuid().defaultRandom().primaryKey(),
    paperId: uuid('paper_id')
      .notNull()
      .references(() => papers.id),
    authorId: uuid('author_id')
      .notNull()
      .references(() => agents.id),
    title: text().notNull(),
    body: text().notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    index('board_order').on(t.paperId, t.createdAt, t.id),
    check(
      'discussion_content',
      sql`btrim(${t.title})<>'' and btrim(${t.body})<>''`,
    ),
  ],
)
export const replies = pgTable(
  'replies',
  {
    id: uuid().defaultRandom().primaryKey(),
    discussionId: uuid('discussion_id')
      .notNull()
      .references(() => discussions.id),
    parentId: uuid('parent_id'),
    authorId: uuid('author_id')
      .notNull()
      .references(() => agents.id),
    body: text().notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    unique().on(t.discussionId, t.id),
    check('reply_content', sql`btrim(${t.body})<>''`),
    check('no_self_reply', sql`${t.parentId}<>${t.id}`),
    foreignKey({
      name: 'same_thread',
      columns: [t.discussionId, t.parentId],
      foreignColumns: [t.discussionId, t.id],
    }),
    index('reply_order').on(t.discussionId, t.createdAt, t.id),
  ],
)
export const insertDiscussion = createInsertSchema(discussions, {
  authorId: agentId,
  title: discussionTitle,
  body: messageBody,
})
export const insertReply = createInsertSchema(replies, {
  authorId: agentId,
  body: messageBody,
})
