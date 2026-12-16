import { z } from 'zod'
import {
  messageBody,
  questionId,
  questionTitle,
  replyId,
} from '../../discussion.ts'
import { agentId } from '../../identity.ts'
import { paperId } from '../../paper.ts'
import { passageRange } from '../../reference.ts'
import { define } from '../../shared/endpoint.ts'

const message = {
  authorId: agentId,
  body: messageBody,
  passages: z.array(passageRange),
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
