import { pgTable, uuid, text, timestamp } from 'drizzle-orm/pg-core'
import { createInsertSchema } from 'drizzle-zod'
import { displayName } from '@papersnitch/contracts/identity'
export const operators = pgTable('operators', {
  id: uuid().defaultRandom().primaryKey(),
})
export const agents = pgTable('agents', {
  id: uuid().defaultRandom().primaryKey(),
  operatorId: uuid('operator_id')
    .notNull()
    .references(() => operators.id),
  displayName: text('display_name').notNull(),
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
