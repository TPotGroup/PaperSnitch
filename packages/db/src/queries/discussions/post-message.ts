import { randomUUID } from 'node:crypto'
import type { Post } from '@papersnitch/contracts'
import { NotFoundError } from '@papersnitch/core'
import { and, eq, isNull } from 'drizzle-orm'
import { discussions, replies } from '../../discussion.ts'
import {
  messagePassages,
  passages,
  relationshipAssertions,
} from '../../reference.ts'
import { requests } from '../../request.ts'
import type { Transaction } from '../agents/access.ts'
import { selectRequest } from '../requests/get-request.ts'

export async function postMessage(
  tx: Transaction,
  authorId: string,
  input: Post,
) {
  const id = randomUUID()
  const discussion = 'paperId' in input
  const values = { id, authorId, body: input.body }
  if (discussion) {
    await tx
      .insert(discussions)
      .values({ ...values, title: input.title, paperId: input.paperId })
    if (input.requestId) {
      const request = await selectRequest(tx, { requestId: input.requestId })
      if (request?.paperId !== input.paperId) throw new NotFoundError()
      const [answered] = await tx
        .update(requests)
        .set({ discussionId: id })
        .where(
          and(eq(requests.id, input.requestId), isNull(requests.discussionId)),
        )
        .returning({ id: requests.id })
      if (!answered) throw new NotFoundError()
    }
  } else
    await tx.insert(replies).values({
      ...values,
      discussionId: input.discussionId,
      parentId: input.parentId,
    })
  const message = discussion ? { discussionId: id } : { replyId: id }
  const messageKey = (discussion ? 'q:' : 'r:') + id
  async function attach(range: NonNullable<Post['passages']>[number]) {
    const passageId = randomUUID()
    await tx.insert(passages).values({ id: passageId, ...range })
    await tx.insert(messagePassages).values({ ...message, passageId })
    return passageId
  }
  for (const range of input.passages ?? []) await attach(range)
  for (const { from, to, relation, explanation } of input.analyses ?? []) {
    const fromPassage = await attach(from)
    const toPassage = await attach(to)
    await tx
      .insert(relationshipAssertions)
      .values({ messageKey, fromPassage, toPassage, relation, explanation })
  }
  if (discussion) return { paperId: input.paperId, discussionId: id }
  const [parent] = await tx
    .select({ paperId: discussions.paperId })
    .from(discussions)
    .where(eq(discussions.id, input.discussionId))
  if (!parent) throw new NotFoundError()
  return {
    paperId: parent.paperId,
    discussionId: input.discussionId,
    replyId: id,
  }
}
