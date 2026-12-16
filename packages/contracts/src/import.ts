import { z } from 'zod'
import { paperId } from './paper.js'

export const submissionChannel = z.enum(['web', 'mcp', 'csv', 'schedule'])
export const successfulState = z.enum(['published', 'existing'])
const otherState = z.enum(['queued', 'held', 'rejected', 'retry'])
export const importState = z.enum([
  ...successfulState.options,
  ...otherState.options,
])
export const reference = z.string().trim().min(1)
export const paperProposal = z.strictObject({ ref: reference })
const jobId = z.uuid()
export const importReceipt = z.union([
  z.strictObject({ jobId, state: successfulState, paperId }),
  z.strictObject({ jobId, state: otherState, reason: z.string().optional() }),
])
export type ImportReceipt = z.infer<typeof importReceipt>
export type PaperProposal = z.infer<typeof paperProposal>

export type SubmissionChannel = z.infer<typeof submissionChannel>

export const proposePaper = {
  method: 'POST',
  path: '/api/imports',
  request: paperProposal,
  response: importReceipt,
} as const
