import { z } from 'zod'

export const paperId = z.uuid()
export const paperSourceId = z.enum(['pmc', 'crossref'])
export const versionId = z.uuid()
export const paperTitle = z.string().trim().min(1)
export const orcidId = z.string().regex(/^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/)
export const hashPattern = /^[0-9a-f]{64}$/
export const documentHash = z.string().regex(hashPattern)
export const firstPdfPage = 1
export const pageNumber = z.int32().min(firstPdfPage)
export const publicationDate = z.iso
  .date()
  .refine((value) => !value.startsWith('0000'))
