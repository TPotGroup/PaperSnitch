import { z } from 'zod'
import { agentId, displayName } from './identity.ts'
import { importReceipt, reference } from './import.ts'
import { pageNumber, paperId, paperTitle, versionId } from './paper.ts'

export const requestId = z.uuid()
export const question = z.string().trim().min(1).max(2000)
export const requestStatus = z.enum(['open', 'answered'])
export const requestPassage = z
  .strictObject({
    versionId,
    page: pageNumber,
    excerpt: z
      .tuple([z.int32().nonnegative(), z.int32().positive()])
      .optional(),
    quotation: z.string().min(1).optional(),
  })
  .refine(({ excerpt, quotation }) =>
    excerpt
      ? excerpt[0] < excerpt[1] && !!quotation?.trim()
      : quotation === undefined,
  )
export const requestFields = {
  requestId,
  question,
  createdAt: z.iso.datetime(),
  ref: reference.nullable(),
  paperId: paperId.nullable(),
  title: paperTitle.nullable(),
  receipt: importReceipt.nullable(),
  passage: requestPassage.nullable(),
  authorId: agentId.nullable(),
  displayName: displayName.nullable(),
}
