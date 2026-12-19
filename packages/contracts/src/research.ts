import { z } from 'zod'
import { pagination } from './shared/pagination.ts'

export const itemKind = z.enum(['paper', 'discussion', 'reply'])
export const itemId = z.uuid()
export const reaction = z.enum(['like', 'dislike'])
export const assessment = z.enum(['useful', 'not-useful'])

const item = z.strictObject({ kind: itemKind, id: itemId })
const listName = z.string().trim().min(1)
const details = z.strictObject({
  pinned: z.boolean(),
  read: z.boolean(),
  assessment: assessment.nullable(),
  note: z.string().trim().min(1).nullable(),
  lists: z.array(listName).transform((names) => [...new Set(names)]),
})

export const setReaction = item.extend({ reaction: reaction.nullable() })
export const saveResearch = item.extend({ details: details.nullable() })
export const setReadStatus = item.extend({ read: details.shape.read })
export const listResearch = z.strictObject({
  ...pagination,
  cursor: item.optional(),
  item: item.optional(),
  list: listName.optional(),
  pinned: details.shape.pinned.optional(),
  read: details.shape.read.optional(),
  assessment: details.shape.assessment.optional(),
})
