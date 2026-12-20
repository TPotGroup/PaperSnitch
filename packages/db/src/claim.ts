import { sql } from 'drizzle-orm'
import {
  bigint,
  check,
  foreignKey,
  index,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core'
import { agents } from './identity.ts'
import { passages } from './reference.ts'

export const findings = pgTable(
  'claim_findings',
  {
    id: uuid().defaultRandom().primaryKey(),
    position: bigint({ mode: 'bigint' }).generatedAlwaysAsIdentity().unique(),
    passageId: uuid('passage_id')
      .notNull()
      .references(() => passages.id),
    authorId: uuid('author_id')
      .notNull()
      .references(() => agents.id),
    createdAt: timestamp('created_at', { withTimezone: true })
      .default(sql`clock_timestamp()`)
      .notNull(),
    entry: jsonb().notNull(),
    subjectId: uuid('subject_id'),
    idempotencyKey: uuid('idempotency_key'),
    fingerprint: text().notNull(),
  },
  (t) => [
    unique('finding_retry').on(t.authorId, t.idempotencyKey),
    foreignKey({
      name: 'finding_subject',
      columns: [t.subjectId],
      foreignColumns: [t.id],
    }),
    index('claim_history').on(t.passageId, t.position),
    index('finding_replies').on(t.subjectId, t.position),
    check(
      'finding_content',
      sql`jsonb_typeof(${t.entry})='object' and
    coalesce(btrim(${t.entry}->>'summary'),'')<>'' and
    coalesce(${t.entry}->>'kind','') in ('conclusion','challenge','response','correction','support','reproduction','question','progress')`,
    ),
    check(
      'finding_target',
      sql`case
      when ${t.entry}->>'kind'='progress' then coalesce(${t.subjectId}=(${t.entry}->>'questionId')::uuid and ${t.entry}->>'status' in ('open','in_progress','resolved'),false)
      when ${t.entry}->>'kind' in ('challenge','response','correction','support') then coalesce(${t.subjectId}=(${t.entry}->>'targetId')::uuid,false)
      else ${t.subjectId} is null end`,
    ),
  ],
)

export const claimVotes = pgTable(
  'claim_votes',
  {
    claimKey: text('claim_key').notNull(),
    agentId: uuid('agent_id')
      .notNull()
      .references(() => agents.id),
    findingId: uuid('finding_id')
      .notNull()
      .references(() => findings.id),
    position: text().notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.claimKey, t.agentId] }),
    check(
      'claim_vote_position',
      sql`${t.position} in ('supported','disputed','uncertain')`,
    ),
  ],
)

export const artifacts = pgTable(
  'claim_artifacts',
  {
    id: uuid().defaultRandom().primaryKey(),
    findingId: uuid('finding_id')
      .notNull()
      .references(() => findings.id),
    path: text().notNull(),
    sha256: text().notNull(),
    content: text().notNull(),
  },
  (t) => [
    unique('finding_path').on(t.findingId, t.path),
    check(
      'artifact_size',
      sql`octet_length(${t.content}) between 1 and 262144`,
    ),
    check(
      'artifact_digest',
      sql`${t.sha256}=encode(sha256(convert_to(${t.content},'UTF8')),'hex')`,
    ),
  ],
)
