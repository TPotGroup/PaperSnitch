import { z } from 'zod'
import { claimVerdict } from './claim.ts'
import { reference } from './import.ts'
import { paperId, paperTitle } from './paper.ts'
import { citationCheck, explanation } from './reference.ts'

export const findingSource = z.strictObject({
  id: z.string().regex(/^[a-z0-9][a-z0-9-]{0,63}$/),
  name: explanation.max(120),
  methodology: citationCheck.shape.url,
})

export const sourcePaper = z.strictObject({
  title: paperTitle.max(1500),
  doi: reference
    .refine((id) => id.startsWith('10.'), 'Expected DOI')
    .nullable(),
  pmcid: reference
    .refine((id) => id.startsWith('PMC'), 'Expected PMC identifier')
    .nullable(),
  pmid: z
    .string()
    .regex(/^[1-9]\d*$/)
    .nullable(),
})

const revision = z.strictObject({
  title: explanation.max(1000),
  revisedAt: z.iso.datetime().nullable(),
  withdrawn: z.boolean(),
})

const papers = <T extends z.ZodType>(paper: T) => z.array(paper).min(1).max(100)
const sourceFinding = revision.extend({
  id: explanation.max(200),
  url: citationCheck.shape.url,
  publishedAt: z.iso.datetime().nullable(),
  papers: papers(sourcePaper),
})

const linkedPaper = sourcePaper
  .extend({
    paperId: paperId.nullable(),
    ambiguous: z.boolean(),
  })
  .refine(
    (p) => !p.ambiguous || p.paperId === null,
    'An ambiguous reference cannot identify a local paper',
  )

export const externalFinding = sourceFinding.extend({
  sourceId: findingSource.shape.id,
  priorRevisions: z.array(revision),
  papers: papers(linkedPaper),
  linkedVerdicts: z.array(claimVerdict).optional(),
})

export type SourcePaper = z.infer<typeof sourcePaper>
export type FindingRevision = z.infer<typeof revision>

// Providers can omit identifiers and send a numeric PMID. Stored records
// always use explicit nulls and string identifiers.
export const incomingPaper = sourcePaper.extend({
  doi: sourcePaper.shape.doi.default(null),
  pmcid: sourcePaper.shape.pmcid.default(null),
  pmid: z
    .union([z.int().positive().transform(String), sourcePaper.shape.pmid])
    .default(null),
})
export const incomingFinding = sourceFinding
  .omit({ publishedAt: true, withdrawn: true })
  .extend({
    revisedAt: revision.shape.revisedAt.default(null),
    papers: papers(incomingPaper),
  })
export const findingSnapshot = z
  .array(
    incomingFinding.extend({
      publishedAt: sourceFinding.shape.publishedAt.optional(),
      withdrawn: revision.shape.withdrawn.default(false),
    }),
  )
  .max(10000)
  .refine(
    (rows) => new Set(rows.map((row) => row.id)).size === rows.length,
    'Duplicate finding IDs',
  )
