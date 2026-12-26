import { incomingFinding, incomingPaper } from '@papersnitch/contracts'
import { z } from 'zod'

const timestamp = incomingFinding.shape.revisedAt.unwrap().optional()
// The upstream API includes other metadata. Project only the indexed fields.
const paper = z.object(incomingPaper.shape)
const list = z.object({
  items: z.array(z.object({ id: z.int().positive(), created_at: timestamp })),
  total_pages: z.int().nonnegative(),
})
const detail = z.object({
  finding: z.object({
    id: z.int().positive(),
    title: incomingFinding.shape.title,
    lay_title: z.string().nullish(),
    updated_at: timestamp,
  }),
  paper,
  linked_papers: z.array(paper),
})

const origin = 'https://audit.science'
export const auditScience = {
  id: 'audit-science',
  name: 'Audit Science',
  methodology: origin + '/methodology',
  origin,
  async list(page, limit, read) {
    const payload = list.parse(
      await read(
        '/rpc/findings.list?sort=newest&page=' + page + '&page_size=' + limit,
      ),
    )
    return {
      items: payload.items.map(({ id, created_at }) => ({
        id: String(id),
        publishedAt: created_at,
      })),
      nextPage: page < payload.total_pages ? page + 1 : 1,
    }
  },
  async get(id, read) {
    const data = await read(
      '/rpc/findings.get?id=' + encodeURIComponent(id),
      true,
    )
    if (data === null || data === undefined) return data
    const result = detail.parse(data)
    return {
      id: String(result.finding.id),
      url: origin + '/finding/' + result.finding.id,
      title: result.finding.lay_title?.trim() || result.finding.title,
      revisedAt: result.finding.updated_at,
      papers: [result.paper, ...result.linked_papers],
    }
  },
}
