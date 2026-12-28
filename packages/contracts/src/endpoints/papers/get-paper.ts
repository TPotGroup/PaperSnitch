import { z } from 'zod'
import {
  documentHash,
  orcidId,
  pageNumber,
  paperId,
  paperTitle,
  versionId,
} from '../../paper.ts'
import { define } from '../../shared/endpoint.ts'
import { commaSeparated, positiveDecimal } from '../../shared/query.ts'
import { tagId } from '../../tags-and-categories.ts'

export const getPaper = define.get('/api/papers/:paperId', {
  params: z.strictObject({ paperId }),
  query: z.strictObject({
    versionId: versionId.optional(),
    pages: z
      .union([
        z.literal('all'),
        commaSeparated(positiveDecimal.pipe(pageNumber)),
      ])
      .optional(),
  }),
  response: z.strictObject({
    paperId,
    title: paperTitle,
    versionId,
    versions: z
      .array(
        z.strictObject({
          versionId,
          published: z.string().nullable(),
          sha256: documentHash,
        }),
      )
      .min(1),
    identifiers: z.array(
      z.strictObject({ scheme: z.string(), value: z.string() }),
    ),
    tagIds: z.array(tagId),
    pdfUrl: z.httpUrl(),
    authors: z.array(z.string()),
    authorOrcids: z.array(orcidId.nullable()).optional(),
    journal: z.string().nullable(),
    published: z.string().nullable(),
    abstract: z.string().nullable(),
    licenceUrl: z.httpUrl(),
    attribution: z.string(),
    notices: z.array(z.string()),
    pageCount: pageNumber,
    pages: z.array(z.strictObject({ page: pageNumber, text: z.string() })),
  }),
})
