import { z } from 'zod'
import type { article } from './jats.ts'

const pmcid = z.string().regex(/^PMC[1-9]\d*$/)
const match = z.object({
  pmcid,
  versions: z
    .array(
      z.object({
        current: z.boolean(),
        pmcid: z.string().regex(/^PMC[1-9]\d*\.[1-9]\d*$/),
      }),
    )
    .min(1),
})
const failure = z.object({
  status: z.literal('error'),
  errmsg: z.string().min(1),
})

export const conversion = z.object({
  status: z.literal('ok'),
  records: z.tuple([z.union([failure, match])]),
})

export const metadata = z.object({
  pmcid,
  version: z.int().positive(),
  doi: z.string().nullable(),
  pdf_url: z.string().optional(),
  is_manuscript: z.boolean(),
  is_historical_ocr: z.boolean(),
  license_code: z.string().nullable(),
})
export type PmcArticle = {
  root: ReturnType<typeof article>
  info: z.infer<typeof metadata>
  version: string
  sourceUrl: string
  retrievedAt: string
}
