import { z } from 'zod'
import { pageNumber, versionId } from './paper.ts'

export const passageFields = {
  versionId,
  firstPage: pageNumber,
  lastPage: pageNumber,
}

export const orderedPages = ({
  firstPage,
  lastPage,
}: {
  firstPage: number
  lastPage: number
}) => firstPage <= lastPage

export const passageRange = z.strictObject(passageFields).refine(orderedPages)
export const explanation = z.string().trim().min(1)
export const passage = passageRange.safeExtend({
  locator: z.string().trim().min(1).optional(),
  quotation: z.string().trim().min(1).optional(),
})
export const analysis = z.strictObject({
  relation: z.string().trim().min(1),
  explanation,
  from: passage,
  to: passage,
})

export const passageSource = z.discriminatedUnion('status', [
  z.strictObject({ status: z.literal('unavailable') }),
  z.strictObject({
    status: z.enum(['match', 'no-match', 'unquoted']),
    page: pageNumber,
    text: z.string().min(1),
    startsMidPage: z.boolean(),
    endsMidPage: z.boolean(),
  }),
])

export const analysisWithSource = analysis.extend({
  sources: z.strictObject({ from: passageSource, to: passageSource }),
})
