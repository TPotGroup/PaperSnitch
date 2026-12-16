import {
  categoryId,
  color,
  colorPattern,
  emoji,
  hasValidCategory,
  label,
  tagGroup,
  tagId,
  targetKind,
} from '@papersnitch/contracts'
import { sql } from 'drizzle-orm'
import {
  check,
  foreignKey,
  pgTable,
  pgView,
  primaryKey,
  text,
} from 'drizzle-orm/pg-core'
import { createInsertSchema } from 'drizzle-zod'
import { sourceRecords } from './paper.ts'

const presentation = () => ({
  label: text().notNull(),
  emoji: text().notNull(),
  color: text().notNull(),
})
export const categories = pgTable(
  'categories',
  { id: text().primaryKey(), ...presentation() },
  (t) => [
    check(
      'category_color',
      sql`${t.color} ~ ${colorPattern.source}`.inlineParams(),
    ),
  ],
)
export const tags = pgTable(
  'tags',
  {
    id: text().primaryKey(),
    group: text().$type<(typeof tagGroup.options)[number]>().notNull(),
    categoryId: text('category_id').references(() => categories.id),
    ...presentation(),
  },
  (t) => [
    check('tag_color', sql`${t.color} ~ ${colorPattern.source}`.inlineParams()),
    check(
      'tag_group',
      sql`${t.group} in ${tagGroup.options} and (${t.group}='topic')=(${t.categoryId} is not null)`.inlineParams(),
    ),
  ],
)
const termKey = () => ({
  source: text().notNull(),
  vocabulary: text().notNull(),
  termKey: text('term_key').notNull(),
})
export const termMappings = pgTable(
  'term_mappings',
  {
    ...termKey(),
    targetKind: text('target_kind')
      .$type<(typeof targetKind.options)[number]>()
      .notNull(),
    targetId: text('target_id').notNull(),
    categoryRef: text('category_ref')
      .generatedAlwaysAs(
        sql`case when target_kind='category' then target_id end`,
      )
      .references(() => categories.id),
    tagRef: text('tag_ref')
      .generatedAlwaysAs(sql`case when target_kind='tag' then target_id end`)
      .references(() => tags.id),
  },
  (t) => [
    primaryKey({
      columns: [t.source, t.vocabulary, t.termKey, t.targetKind, t.targetId],
    }),
    check(
      'target_kind',
      sql`${t.targetKind} in ${targetKind.options}`.inlineParams(),
    ),
  ],
)
export const sourceTerms = pgTable(
  'source_terms',
  {
    source: text().notNull(),
    recordId: text('record_id').notNull(),
    vocabulary: text().notNull(),
    termKey: text('term_key').notNull(),
    originalLabel: text('original_label').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.source, t.recordId, t.vocabulary, t.termKey] }),
    foreignKey({
      name: 'term_record',
      columns: [t.source, t.recordId],
      foreignColumns: [sourceRecords.source, sourceRecords.recordId],
    }),
  ],
)
export const resolvedTerms = pgView('resolved_terms', {
  ...termKey(),
  recordId: text('record_id'),
  originalLabel: text('original_label'),
  targetKind: text('target_kind'),
  targetId: text('target_id'),
  categoryId: text('category_id'),
})
  .as(sql`select s.*, m.target_kind, m.target_id, coalesce(m.category_ref,t.category_id) as category_id
from source_terms s left join term_mappings m using (source,vocabulary,term_key)
left join tags t on t.id=m.tag_ref`)
export const insertCategory = createInsertSchema(categories, {
  id: categoryId,
  color,
  label,
  emoji,
})
export const insertTag = createInsertSchema(tags, {
  id: tagId,
  emoji,
  categoryId: categoryId.nullish(),
  color,
  label,
  group: tagGroup,
}).refine(hasValidCategory)
export const insertMapping = createInsertSchema(termMappings, { targetKind })
