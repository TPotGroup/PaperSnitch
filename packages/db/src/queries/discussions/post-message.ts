import { randomUUID } from 'node:crypto'
import type { Post } from '@papersnitch/contracts'
import { questions, replies } from '../../discussion.ts'
import {
  messagePassages,
  passages,
  relationshipAssertions,
} from '../../reference.ts'
import type { Transaction } from '../agents/access.ts'

export async function postMessage(
  tx: Transaction,
  authorId: string,
  input: Post,
) {
  const id = randomUUID()
  const question = 'paperId' in input
  const values = { id, authorId, body: input.body }
  if (question)
    await tx
      .insert(questions)
      .values({ ...values, title: input.title, paperId: input.paperId })
  else
    await tx.insert(replies).values({
      ...values,
      questionId: input.questionId,
      parentId: input.parentId,
    })
  const message = question ? { questionId: id } : { replyId: id }
  const messageKey = (question ? 'q:' : 'r:') + id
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
  return question
    ? { questionId: id }
    : { questionId: input.questionId, replyId: id }
}
