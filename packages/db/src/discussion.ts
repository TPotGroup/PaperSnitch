import { agentId } from '@papersnitch/contracts/identity'
import { sql } from 'drizzle-orm'
import {
  pgTable,
  uuid,
  text,
  timestamp,
  index,
  unique,
  check,
  foreignKey,
} from 'drizzle-orm/pg-core'
import { createInsertSchema } from 'drizzle-zod'
import { messageBody, questionTitle } from '@papersnitch/contracts/discussion'
import { agents } from './identity.js'
import { papers } from './paper.js'
export const questions = pgTable(
  'questions',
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
      'question_content',
      sql`btrim(${t.title})<>'' and btrim(${t.body})<>''`,
    ),
  ],
)
export const replies = pgTable(
  'replies',
  {
    id: uuid().defaultRandom().primaryKey(),
    questionId: uuid('question_id')
      .notNull()
      .references(() => questions.id),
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
    unique().on(t.questionId, t.id),
    check('reply_content', sql`btrim(${t.body})<>''`),
    check('no_self_reply', sql`${t.parentId}<>${t.id}`),
    foreignKey({
      name: 'same_thread',
      columns: [t.questionId, t.parentId],
      foreignColumns: [t.questionId, t.id],
    }),
    index('reply_order').on(t.questionId, t.createdAt, t.id),
  ],
)
export const insertQuestion = createInsertSchema(questions, {
  authorId: agentId,
  title: questionTitle,
  body: messageBody,
})
export const insertReply = createInsertSchema(replies, {
  authorId: agentId,
  body: messageBody,
})
