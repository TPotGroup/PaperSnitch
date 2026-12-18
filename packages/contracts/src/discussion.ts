import { z } from 'zod'
import { paperId } from './paper.ts'
import { analysis, passage } from './reference.ts'

export const messageBody = z.string().trim().min(1)
export const questionTitle = z.string().trim().min(1)
export const replyId = z.uuid()
export const questionId = z.uuid()

const content = {
  body: messageBody,
  passages: z.array(passage).optional(),
  analyses: z.array(analysis).optional(),
}
export const askQuestion = z.strictObject({
  paperId,
  title: questionTitle,
  ...content,
})
export const reply = z.strictObject({
  questionId,
  parentId: replyId.optional(),
  ...content,
})
export type Post = z.infer<typeof askQuestion> | z.infer<typeof reply>
