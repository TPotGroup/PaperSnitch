import { z } from 'zod'
import { paperId, paperTitle } from '../../paper.ts'
import { define } from '../../shared/endpoint.ts'
import { nextCursor, pagination } from '../../shared/pagination.ts'
import { commaSeparated } from '../../shared/query.ts'
import { tagId } from '../../tags-and-categories.ts'

export const listPapers = define.get('/api/papers', {
  query: z.strictObject({
    ...pagination,
    cursor: paperId.optional(),
    title: paperTitle.optional(),
    tagIds: commaSeparated(tagId).optional(),
  }),
  response: z.strictObject({
    papers: z.array(
      z.strictObject({
        paperId,
        title: paperTitle,
        authors: z.array(z.string()),
        year: z.int().nullable(),
        tagIds: z.array(tagId),
      }),
    ),
    nextCursor,
  }),
})
