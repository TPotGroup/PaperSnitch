import { z } from 'zod'
import { pageNumber, paperId, paperTitle, versionId } from '../../paper.ts'
import { define } from '../../shared/endpoint.ts'
import { commaSeparated, positiveDecimal } from '../../shared/query.ts'

export const getPaper = define.get('/api/papers/:paperId', {
  params: z.strictObject({ paperId }),
  query: z.strictObject({
    versionId: versionId.optional(),
    pages: commaSeparated(positiveDecimal.pipe(pageNumber)).optional(),
  }),
  response: z.strictObject({
    paperId,
    title: paperTitle,
    versionId,
    pdfUrl: z.httpUrl(),
    pages: z.array(z.strictObject({ page: pageNumber, text: z.string() })),
  }),
})
