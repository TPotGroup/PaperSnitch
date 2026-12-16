import { z } from 'zod'

export const colorPattern = /^#[0-9a-fA-F]{6}$/
export const color = z.string().regex(colorPattern)
export const tagGroup = z.enum(['topic', 'design'])
export const targetKind = z.enum(['category', 'tag'])
export const label = z.string().trim().min(1)
export const tagId = z.string().trim().min(1)
export const categoryId = z.string().trim().min(1)
export const emoji = z.string().trim().min(1)

export function hasValidCategory(tag: {
  group: z.infer<typeof tagGroup>
  categoryId?: string | null | undefined
}) {
  return (tag.group === 'topic') === (typeof tag.categoryId === 'string')
}
