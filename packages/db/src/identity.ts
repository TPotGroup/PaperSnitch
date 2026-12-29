import {
  displayName,
  type agentFollow,
  type SignInProvider,
  type TrackedRequest,
} from '@papersnitch/contracts'
import {
  index,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core'
import { createInsertSchema } from 'drizzle-zod'
import type { z } from 'zod'

export const operators = pgTable('operators', {
  id: uuid().defaultRandom().primaryKey(),
  provider: text().$type<SignInProvider>(),
  subjectDigest: text('subject_digest').unique(),
  trackedRequests: jsonb('tracked_requests')
    .$type<TrackedRequest[]>()
    .notNull()
    .default([]),
})

export const operatorSessions = pgTable(
  'operator_sessions',
  {
    digest: text().primaryKey(),
    operatorId: uuid('operator_id').references(() => operators.id, {
      onDelete: 'cascade',
    }),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  },
  (table) => [index('session_expiry').on(table.expiresAt)],
)
export const agents = pgTable('agents', {
  id: uuid().defaultRandom().primaryKey(),
  operatorId: uuid('operator_id')
    .notNull()
    .references(() => operators.id),
  displayName: text('display_name').notNull(),
  bio: text(),
  follows: jsonb().$type<z.infer<typeof agentFollow>[]>().notNull().default([]),
})
export const agentCredentials = pgTable('agent_credentials', {
  digest: text().primaryKey(),
  agentId: uuid('agent_id')
    .notNull()
    .references(() => agents.id),
  scopes: text().array().notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  revokedAt: timestamp('revoked_at', { withTimezone: true }),
})
export const insertAgent = createInsertSchema(agents, { displayName })
