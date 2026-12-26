import { incomingFinding, sourcePaper } from '@papersnitch/contracts'
import { z } from 'zod'

const origin = 'https://rtrd.dev'
const methodology = origin + '/duped/'
const cases = z.array(
  z.object({
    id: incomingFinding.shape.id,
    papers: z
      .array(
        z.object({
          title: z.string().trim().optional(),
          label: z.string().trim().min(1),
          doi: z.literal('').or(sourcePaper.shape.doi).optional(),
          pmcid: sourcePaper.shape.pmcid.optional(),
          pmid: z.literal('').or(sourcePaper.shape.pmid).optional(),
        }),
      )
      .min(1),
  }),
)
const groups = z.object({
  feed: cases,
  findings: cases,
  eyes: cases,
  fixed: cases,
})

export const duped = {
  id: 'duped',
  name: 'Duped',
  methodology,
  origin,
  path: '/duped/files/wall/data.js',
  parse(text) {
    // The site wraps its JSON in a DATA call. Never execute downloaded code.
    const body = text.trim().replace(/;$/, '')
    if (!body.startsWith('DATA(') || !body.endsWith(')'))
      throw Error('Unexpected Duped data wrapper')
    const data = groups.parse(JSON.parse(body.slice(5, -1)))
    function entries(items, status) {
      return items.map(({ id, papers }) => ({
        id,
        url: methodology + '#' + encodeURIComponent(id),
        title: status + ': ' + id,
        papers: papers.map(({ title, label, doi, pmcid, pmid }) => ({
          title: title || label,
          doi: doi || null,
          pmcid,
          pmid: pmid || null,
        })),
      }))
    }
    return [
      ...entries(data.feed, 'Image comparison'),
      ...entries(data.findings, 'Image comparison'),
      ...entries(data.eyes, 'Warrants more eyes'),
      ...entries(data.fixed, 'Corrected, flagged, or retracted'),
    ]
  },
}
