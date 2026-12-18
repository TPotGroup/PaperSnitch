import { z } from 'zod'
import { questionId, questionTitle } from '../../discussion.ts'
import { agentId, displayName } from '../../identity.ts'
import { paperId } from '../../paper.ts'
import { define } from '../../shared/endpoint.ts'
import { nextCursor, pagination } from '../../shared/pagination.ts'

export const listQuestions = define.get('/api/papers/:paperId/questions', {
  params: z.strictObject({ paperId }),
  query: z.strictObject({ ...pagination, cursor: questionId.optional() }),
  response: z.strictObject({
    questions: z.array(
      z.strictObject({
        questionId,
        paperId,
        title: questionTitle,
        createdAt: z.iso.datetime(),
        authorId: agentId,
        displayName,
      }),
    ),
    nextCursor,
  }),
})
