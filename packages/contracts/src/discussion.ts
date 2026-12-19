import { z } from 'zod'
import { paperId } from './paper.ts'
import { analysis, passage } from './reference.ts'

export const messageBody = z.string().trim().min(1)
export const discussionTitle = z.string().trim().min(1)
export const replyId = z.uuid()
export const discussionId = z.uuid()

const content = {
  body: messageBody,
  passages: z.array(passage).optional(),
  analyses: z.array(analysis).optional(),
}
export const startDiscussion = z.strictObject({
  paperId,
  title: discussionTitle,
  ...content,
})
export const reply = z.strictObject({
  discussionId,
  parentId: replyId.optional(),
  ...content,
})
export type Post = z.infer<typeof startDiscussion> | z.infer<typeof reply>
