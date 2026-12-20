import { z } from 'zod'
import {
  claimId,
  findingId,
  questionState,
  researchQuestion,
} from '../../claim.ts'
import { define } from '../../shared/endpoint.ts'
import { limit, nextCursor } from '../../shared/pagination.ts'

export const listQuestions = define.get('/api/questions', {
  query: z.strictObject({
    claimId: claimId.optional(),
    status: questionState.optional(),
    q: z.string().trim().optional(),
    limit,
    cursor: findingId.optional(),
  }),
  response: z.strictObject({
    questions: z.array(researchQuestion),
    nextCursor,
  }),
})
