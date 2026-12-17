import type { Database } from '../../connection/database.ts'
import { categories, tags } from '../../tags-and-categories.ts'

export async function selectTags(db: Database) {
  const [categoryRows, tagRows] = await Promise.all([
    db
      .select({
        id: categories.id,
        label: categories.label,
        emoji: categories.emoji,
        color: categories.color,
      })
      .from(categories)
      .orderBy(categories.label, categories.id),
    db
      .select({
        id: tags.id,
        label: tags.label,
        emoji: tags.emoji,
        color: tags.color,
        group: tags.group,
        categoryId: tags.categoryId,
      })
      .from(tags)
      .orderBy(tags.label, tags.id),
  ])
  return { categories: categoryRows, tags: tagRows }
}
