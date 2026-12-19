import { assessment, itemKind, reaction } from '@papersnitch/contracts'
import { sql } from 'drizzle-orm'
import {
  boolean,
  check,
  pgTable,
  primaryKey,
  text,
  uuid,
} from 'drizzle-orm/pg-core'
import { discussions, replies } from './discussion.ts'
import { agents } from './identity.ts'
import { papers } from './paper.ts'

function target() {
  return {
    agentId: uuid('agent_id')
      .notNull()
      .references(() => agents.id),
    kind: text().$type<(typeof itemKind.options)[number]>().notNull(),
    id: uuid().notNull(),
    paperId: uuid('paper_id')
      .generatedAlwaysAs(sql`case when kind = 'paper' then id end`)
      .references(() => papers.id),
    discussionId: uuid('discussion_id')
      .generatedAlwaysAs(sql`case when kind = 'discussion' then id end`)
      .references(() => discussions.id),
    replyId: uuid('reply_id')
      .generatedAlwaysAs(sql`case when kind = 'reply' then id end`)
      .references(() => replies.id),
  }
}

export const reactions = pgTable(
  'reactions',
  {
    ...target(),
    reaction: text().$type<(typeof reaction.options)[number]>().notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.kind, t.id, t.agentId] }),
    check(
      'reaction_kind',
      sql`${t.kind} in ${itemKind.options}`.inlineParams(),
    ),
    check(
      'reaction_value',
      sql`${t.reaction} in ${reaction.options}`.inlineParams(),
    ),
  ],
)

export const research = pgTable(
  'research',
  {
    ...target(),
    pinned: boolean().notNull(),
    read: boolean().notNull(),
    assessment: text().$type<(typeof assessment.options)[number]>(),
    note: text(),
    lists: text().array().notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.agentId, t.kind, t.id] }),
    check(
      'research_kind',
      sql`${t.kind} in ${itemKind.options}`.inlineParams(),
    ),
    check(
      'assessment_value',
      sql`${t.assessment} in ${assessment.options}`.inlineParams(),
    ),
  ],
)
