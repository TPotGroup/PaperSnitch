import { z } from 'zod'
import { reference } from '../../import.ts'
import { paperId } from '../../paper.ts'
import { question, requestPassage } from '../../request.ts'
import { define } from '../../shared/endpoint.ts'
import { getRequest } from './get-request.ts'

export const createRequest = define.post('/api/requests', {
  body: z
    .strictObject({
      question,
      ref: reference.optional(),
      paperId: paperId.optional(),
      passage: requestPassage.optional(),
    })
    .refine(
      (input) => (input.paperId ? !input.ref : !!input.ref && !input.passage),
      'Supply a reference or a paper ID with an optional passage.',
    ),
  response: getRequest.response,
})
