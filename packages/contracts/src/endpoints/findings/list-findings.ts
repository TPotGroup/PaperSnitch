import { z } from 'zod'
import { claimVerdictFilter } from '../../claim.ts'
import { externalFinding, findingSource } from '../../findings.ts'
import { paperId } from '../../paper.ts'
import { define } from '../../shared/endpoint.ts'
import { limit } from '../../shared/pagination.ts'
import { positiveDecimal } from '../../shared/query.ts'

export const listFindings = define.get('/api/findings', {
  query: z.strictObject({
    q: z.string().max(250).optional(),
    paper: paperId.optional(),
    source: findingSource.shape.id.optional(),
    verdict: claimVerdictFilter.optional(),
    limit,
    page: z
      .union([z.number(), positiveDecimal])
      .pipe(z.int().min(1).max(100000))
      .default(1),
  }),
  response: z
    .strictObject({
      hasMore: z.boolean(),
      sources: z.array(
        findingSource.extend({
          refreshedAt: z.iso.datetime().nullable(),
          pausedUntil: z.iso.datetime().nullable(),
        }),
      ),
      findings: z.array(externalFinding),
    })
    .refine(({ sources, findings }) => {
      const ids = new Set(sources.map((source) => source.id))
      return (
        ids.size === sources.length &&
        findings.every((item) => ids.has(item.sourceId))
      )
    }, 'Each finding must reference one listed source'),
})
