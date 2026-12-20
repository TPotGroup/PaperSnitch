import { z } from 'zod'
import { paperId } from './paper.ts'

export const submissionChannel = z.enum(['web', 'mcp', 'csv', 'schedule'])
export const successfulState = z.enum(['published', 'existing'])
const otherState = z.enum(['queued', 'held', 'rejected', 'retry'])

export const importState = z.enum([
  ...successfulState.options,
  ...otherState.options,
])
const pmc = /^PMC[1-9]\d*$/i
const pmcLink = /^https:\/\/pmc\.ncbi\.nlm\.nih\.gov\/articles\/([^/]+)\/?$/i
const doi = /^(?:https:\/\/doi\.org\/)?(10\.\d{4,9}\/[a-z0-9._;()/:+-]+)$/i

export const reference = z
  .string()
  .trim()
  .max(1024)
  .transform((value, ctx) => {
    const article = pmcLink.exec(value)?.[1] ?? value
    if (pmc.test(article)) return article.toUpperCase()
    const identifier = doi.exec(value)?.[1]
    if (
      identifier &&
      !identifier
        .split('/')
        .some((part) => !part || part === '.' || part === '..')
    )
      return identifier.toLowerCase()
    ctx.addIssue({
      code: 'custom',
      message: 'Expected a PMC identifier, DOI or approved HTTPS link',
    })
    return z.NEVER
  })
export const paperProposal = z.strictObject({ ref: reference })
export const jobId = z.uuid()
export const importReason = z.enum([
  'missing-pdf',
  'missing-record',
  'missing-title',
  'unreadable-pdf',
  'unclear-version',
  'missing-or-unsupported-licence',
  'unclear-exclusions',
  'missing-attribution',
  'missing-evidence',
  'conflicting-identifiers',
  'lease-expired',
  'import-failed',
])
export const importReceipt = z.union([
  z.strictObject({ jobId, ref: reference, state: successfulState, paperId }),
  z.strictObject({
    jobId,
    ref: reference,
    state: otherState,
    reason: importReason.optional(),
  }),
])

export type ImportReceipt = z.infer<typeof importReceipt>
export type PaperProposal = z.infer<typeof paperProposal>
export type SubmissionChannel = z.infer<typeof submissionChannel>
