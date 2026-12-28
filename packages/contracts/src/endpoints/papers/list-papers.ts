import { z } from 'zod'
import {
  orcidId,
  paperId,
  paperSourceId,
  paperTitle,
  versionId,
} from '../../paper.ts'
import { define } from '../../shared/endpoint.ts'
import { nextCursor, pagination } from '../../shared/pagination.ts'
import { commaSeparated, positiveDecimal } from '../../shared/query.ts'
import { decodeTags } from '../../shared/tag-query.ts'
import { categoryId, tagId } from '../../tags-and-categories.ts'

const count = z.int().nonnegative()
const publicationYear = z
  .union([z.number(), positiveDecimal])
  .pipe(z.int().min(1).max(9999))

export const listPapers = define.get('/api/papers', {
  query: z.strictObject({
    ...pagination,
    cursor: paperId.optional(),
    source: paperSourceId.optional(),
    needs: z.literal('classification').optional(),
    title: paperTitle.optional(),
    broaden: z.literal('abstract').optional(),
    categoryId: z
      .preprocess(
        (value) =>
          Array.isArray(value) &&
          value.length === 1 &&
          typeof value[0] === 'string'
            ? value[0]
            : value,
        categoryId,
      )
      .optional(),
    year: publicationYear.optional(),
    yearTo: publicationYear.optional(),
    tagIds: z.preprocess(decodeTags, commaSeparated(tagId)).optional(),
  }),
  response: z.strictObject({
    papers: z.array(
      z.strictObject({
        paperId,
        versionId: versionId.optional(),
        abstractPreview: z.string().nullable().optional(),
        title: paperTitle,
        authors: z.array(z.string()),
        authorOrcids: z.array(orcidId.nullable()).optional(),
        year: z.int().nullable(),
        tagIds: z.array(tagId),
      }),
    ),
    total: count.optional(),
    years: z.array(z.int().min(1).max(9999)).optional(),
    tagCounts: z.record(tagId, count).optional(),
    categoryCounts: z.record(categoryId, count).optional(),
    withoutTagCounts: z.record(tagId, count).optional(),
    nextCursor,
  }),
})
