import { z } from 'zod'

const text = z.string().trim()
const date = z
  .object({ 'date-parts': z.array(z.array(z.int().nullable())) })
  .transform((value) => {
    const parts = []
    for (const part of value['date-parts'][0] ?? []) {
      if (part === null) break
      parts.push(String(part).padStart(2, '0'))
    }
    return parts.join('-')
  })

export const work = z
  .object({
    message: z.object({
      DOI: text,
      title: z.array(text).optional(),
      'container-title': z.array(text).optional(),
      author: z
        .array(
          z.object({
            name: text.optional(),
            given: text.optional(),
            family: text.optional(),
            ORCID: z.string().nullish().catch(undefined),
          }),
        )
        .optional(),
      issued: date,
      published: date.optional(),
      reference: z.array(z.record(z.string(), text)).optional(),
    }),
  })
  .transform((r) => r.message)

export type CrossrefWork = {
  message: z.infer<typeof work>
  sourceUrl: string
  retrievedAt: string
}
