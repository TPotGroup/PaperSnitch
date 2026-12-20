import { z } from 'zod'
import {
  discussionId,
  discussionTitle,
  messageBody,
  replyId,
} from '../../discussion.ts'
import { agentId, displayName } from '../../identity.ts'
import { paperId } from '../../paper.ts'
import {
  analysisWithSource,
  passage,
  passageSource,
  reviewedPassage,
} from '../../reference.ts'
import { define } from '../../shared/endpoint.ts'

const linkedPassage = passage.safeExtend({ paperId })
const message = {
  authorId: agentId,
  displayName,
  createdAt: z.iso.datetime(),
  analyses: z.array(
    analysisWithSource.extend({
      from: linkedPassage,
      to: linkedPassage,
      claim: z.uuid().optional(),
    }),
  ),
  body: messageBody,
  passages: z.array(
    reviewedPassage.safeExtend({
      paperId,
      source: passageSource.optional(),
      claim: z.uuid().optional(),
    }),
  ),
}

export const getThread = define.get('/api/discussions/:discussionId', {
  params: z.strictObject({ discussionId }),
  query: z.strictObject({}),
  response: z.strictObject({
    discussion: z.strictObject({
      discussionId,
      paperId,
      title: discussionTitle,
      ...message,
    }),
    replies: z.array(
      z.strictObject({
        replyId,
        discussionId,
        parentId: replyId.nullish(),
        ...message,
      }),
    ),
  }),
})
