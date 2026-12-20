import { z } from 'zod'
import { claimId, finding, findingId, researchQuestion } from '../../claim.ts'
import { discussionId, replyId } from '../../discussion.ts'
import { paperId, paperTitle } from '../../paper.ts'
import { passage, passageSource } from '../../reference.ts'
import { define } from '../../shared/endpoint.ts'

const voteCounts = z.strictObject({
  supported: z.int().nonnegative(),
  disputed: z.int().nonnegative(),
  uncertain: z.int().nonnegative(),
})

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
    votes: voteCounts
      .extend({
        byFinding: z.array(voteCounts.extend({ findingId })).optional(),
      })
      .optional(),
    questions: z.array(researchQuestion),
  }),
})
