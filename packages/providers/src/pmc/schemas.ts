import type { RecordV1 } from '@papersnitch/core'
import { z } from 'zod'
import type { article } from './jats.ts'

export const pmcid = z.string().regex(/^PMC[1-9]\d*$/)
const match = z.object({
  pmcid,
  doi: z.string().optional(),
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
  title: z.string().trim(),
  xml_url: z.string(),
  pdf_url: z.string().optional(),
  is_manuscript: z.boolean(),
  is_historical_ocr: z.boolean(),
  license_code: z.string().nullable(),
})
type PmcSource = {
  conversionDoi: string | undefined
  sourceUrl: string
  retrievedAt: string
}

export type PartialArticle = PmcSource & {
  issue: NonNullable<RecordV1['issue']>
  info: z.infer<typeof match> | z.infer<typeof metadata>
}

export type PmcArticle = PmcSource & {
  root: ReturnType<typeof article>
  info: z.infer<typeof metadata>
  version: string
}
