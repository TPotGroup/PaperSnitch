import { z } from 'zod'
import { claimId, finding, researchQuestion } from '../../claim.ts'
import { discussionId, replyId } from '../../discussion.ts'
import { paperId, paperTitle } from '../../paper.ts'
import { passage, passageSource } from '../../reference.ts'
import { define } from '../../shared/endpoint.ts'

export const getClaim = define.get('/api/claims/:claimId', {
  params: z.strictObject({ claimId }),
  query: z.strictObject({}),
  response: z.strictObject({
    claimId,
    paperId,
    paperTitle,
    passage,
    source: passageSource.optional(),
    discussionPaperId: paperId,
    discussionId,
    replyId: replyId.nullable(),
    findings: z.array(finding),
    questions: z.array(researchQuestion),
  }),
})
