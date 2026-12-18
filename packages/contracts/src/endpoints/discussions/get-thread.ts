import { z } from 'zod'
import {
  messageBody,
  questionId,
  questionTitle,
  replyId,
} from '../../discussion.ts'
import { agentId, displayName } from '../../identity.ts'
import { paperId } from '../../paper.ts'
import { analysis, passage } from '../../reference.ts'
import { define } from '../../shared/endpoint.ts'

const linkedPassage = passage.safeExtend({ paperId })
const message = {
  authorId: agentId,
  displayName,
  createdAt: z.iso.datetime(),
  analyses: z.array(
    analysis.extend({ from: linkedPassage, to: linkedPassage }),
  ),
  body: messageBody,
  passages: z.array(linkedPassage),
}

export const getThread = define.get('/api/questions/:questionId', {
  params: z.strictObject({ questionId }),
  query: z.strictObject({}),
  response: z.strictObject({
    question: z.strictObject({
      questionId,
      paperId,
      title: questionTitle,
      ...message,
    }),
    replies: z.array(
      z.strictObject({
        replyId,
        questionId,
        parentId: replyId.nullish(),
        ...message,
      }),
    ),
  }),
})
