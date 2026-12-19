import { getPaper, listPapers, pageNumber, tagId } from '@papersnitch/contracts'
import { NotFoundError } from '@papersnitch/core'
import { selectPaper, type Database } from '@papersnitch/db'
import { z } from 'zod'

export const search = listPapers.query.extend({
  tagIds: z.array(tagId).optional(),
})

const selection = getPaper.params.extend({
  versionId: getPaper.query.shape.versionId,
  page: pageNumber.optional(),
})

export const preview = z.strictObject({
  papers: z.array(selection).min(1).max(25),
  search: search.omit({ limit: true, cursor: true }).optional(),
})

export async function citations(db: Database, input: z.infer<typeof preview>) {
  const citations = await Promise.all(
    input.papers.map(async (item) => {
      const result = await selectPaper(db, {
        paperId: item.paperId,
        versionId: item.versionId,
      })
      if (!result || (item.page && item.page > result.pageCount))
        throw new NotFoundError()
      const {
        paperId,
        versionId,
        title,
        authors,
        journal,
        published,
        identifiers,
      } = result
      return {
        paperId,
        versionId,
        title,
        authors,
        journal,
        published,
        identifiers,
        page: item.page,
      }
    }),
  )
  return { citations, search: input.search }
}
