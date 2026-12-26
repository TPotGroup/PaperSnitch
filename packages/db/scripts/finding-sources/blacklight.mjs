import { sourcePaper } from '@papersnitch/contracts'
import { z } from 'zod'

const origin = 'https://blacklight.science'
const path = '/posts/papers-report-rng-data/'
const methodology = origin + path
const rows = z
  .array(
    z.object({
      t: z.string(),
      u: z.string(),
      r: z.string().optional(),
    }),
  )
  .min(1)

export const blacklight = {
  id: 'blacklight',
  name: 'Blacklight',
  origin,
  path,
  methodology,
  parse(html) {
    // Read the table data only. The article also cites unrelated examples.
    const data = /^const DATA\s*=\s*(\{.*\});\s*$/m.exec(html)
    if (!data) throw Error('Blacklight paper table missing')
    const reports = /^const RECIPE_REPORTS\s*=\s*(\{[^;]*\});/m.exec(html)
    const recipes = reports
      ? z
          .record(z.string(), z.string().regex(/^[a-zA-Z0-9_-]+$/))
          .parse(JSON.parse(reports[1]))
      : {}
    const date = /<time datetime="([\d-]+)"/.exec(html)?.[1]
    const publishedAt = date && z.iso.date().parse(date) + 'T00:00:00Z'
    return rows.parse(JSON.parse(data[1]).papers).map(({ t, u, r }) => {
      const doi = sourcePaper.shape.doi
        .unwrap()
        .parse(u.replace(/ \(journal article id [^)]+\)$/i, ''))
      const title = t.replace(/<[^>]+>/g, '').trim()
      const recipe = recipes[u]
      return {
        id: doi,
        title:
          'Random number analysis' + (r ? ' (updated)' : '') + ': ' + title,
        url: methodology + (recipe ? 'recipes/' + recipe + '/' : '#papers'),
        publishedAt,
        papers: [{ title, doi }],
      }
    })
  },
}
