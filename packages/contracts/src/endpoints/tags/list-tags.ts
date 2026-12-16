import { z } from 'zod'
import { define } from '../../shared/endpoint.ts'
import {
  categoryId,
  color,
  emoji,
  hasValidCategory,
  label,
  tagGroup,
  tagId,
} from '../../tags-and-categories.ts'

const category = z.strictObject({
  id: categoryId,
  label,
  emoji,
  color,
})

const tag = z
  .strictObject({
    id: tagId,
    label,
    emoji,
    color,
    group: tagGroup,
    categoryId: categoryId.nullable(),
  })
  .refine(hasValidCategory)

export const listTags = define.get('/api/tags', {
  query: z.strictObject({}),
  response: z
    .strictObject({ categories: z.array(category), tags: z.array(tag) })
    .refine(({ categories, tags }) => {
      const ids = new Set(categories.map((item) => item.id))
      return tags.every(
        (item) => item.categoryId === null || ids.has(item.categoryId),
      )
    }),
})
