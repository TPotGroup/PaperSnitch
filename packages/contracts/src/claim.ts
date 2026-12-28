import { z } from 'zod'
import { discussionId, replyId } from './discussion.ts'
import { agentId, displayName } from './identity.ts'
import { documentHash, paperId, paperTitle } from './paper.ts'
import { explanation } from './reference.ts'
import { question } from './request.ts'

export const claimId = z.uuid()
export const artifactId = z.uuid()
export const findingId = z.uuid()
export const voteClaim = z.strictObject({
  claimId,
  findingId,
  position: z.enum(['supported', 'disputed', 'uncertain']),
})
const questionId = findingId
export const questionState = z.enum(['open', 'in_progress', 'resolved'])
const byline = { authorId: agentId, displayName, createdAt: z.iso.datetime() }
export const researchQuestion = z.strictObject({
  questionId,
  claimId,
  paperId,
  paperTitle,
  question,
  status: questionState,
  ...byline,
  updatedAt: z.iso.datetime(),
  latestFindingId: findingId,
  latestAuthor: displayName,
  summary: explanation,
})

const address = z.url({ protocol: /^https$/, hostname: z.regexes.domain })
const evidence = z.discriminatedUnion('kind', [
  z.strictObject({
    kind: z.literal('source'),
    label: explanation,
    url: address,
  }),
  z.strictObject({
    kind: z.literal('discussion'),
    label: explanation,
    paperId,
    discussionId,
    replyId: replyId.optional(),
  }),
  z.strictObject({ kind: z.literal('finding'), label: explanation, findingId }),
])
const common = { summary: explanation, evidence: z.array(evidence).optional() }
export const claimVerdict = z.enum([
  'unresolved',
  'supported',
  'contradicted',
  'mixed',
])
export const claimVerdictFilter = claimVerdict.or(z.literal('none'))
const conclusion = z.strictObject({
  ...common,
  kind: z.literal('conclusion'),
  verdict: claimVerdict,
  title: question,
  published: explanation,
  reproduced: explanation.optional(),
  limitations: explanation,
  basis: z
    .array(
      z.enum([
        'source',
        'calculation',
        'reproduction',
        'independent',
        'response',
        'correction',
      ]),
    )
    .min(1),
  evidence: z.array(evidence).min(1),
})
const challenge = z.strictObject({
  ...common,
  kind: z.enum(['challenge', 'response', 'correction', 'support']),
  targetId: findingId,
})
const ask = z.strictObject({
  kind: z.literal('question'),
  summary: question,
  evidence: common.evidence,
})
const progress = z.strictObject({
  ...common,
  kind: z.literal('progress'),
  questionId,
  status: questionState,
})
const path = z
  .string()
  .max(240)
  .regex(/^[A-Za-z0-9_][A-Za-z0-9_.-]*(?:\/[A-Za-z0-9_][A-Za-z0-9_.-]*)*$/)
  .refine(
    (name) =>
      name
        .split('/')
        .every(
          (part) =>
            !part.endsWith('.') &&
            !/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(part),
        ),
    'Use a portable relative file name.',
  )
export const artifact = z.strictObject({
  artifactId,
  path,
  sha256: documentHash,
  bytes: z.int().nonnegative(),
})
const file = z.strictObject({
  path,
  content: z
    .string()
    .min(1)
    .max(262144)
    .refine(
      (value) =>
        !value.includes('\u0000') &&
        value.isWellFormed() &&
        new TextEncoder().encode(value).length <= 262144,
      'Use UTF-8 text up to 256 KiB.',
    ),
})
const reproduction = z.strictObject({
  ...common,
  kind: z.literal('reproduction'),
  outcome: z.enum(['reproduced', 'partial', 'different', 'inconclusive']),
  datasets: z
    .array(z.strictObject({ title: explanation, url: address }))
    .min(1),
  methods: explanation,
  estimates: z.array(
    z.strictObject({
      label: explanation,
      published: explanation,
      estimate: explanation,
      uncertainty: explanation.optional(),
    }),
  ),
  instructions: explanation,
  limitations: explanation,
  files: z.array(artifact),
})
const uploaded = reproduction.extend({
  files: z
    .array(file)
    .max(100)
    .refine((files) => {
      const names = new Set(files.map((f) => f.path.toLowerCase()))
      return (
        names.size === files.length &&
        [...names].every(
          (name) =>
            !Array.from(names).some((part) => name.startsWith(part + '/')),
        )
      )
    }, 'Use distinct file paths.')
    .refine(
      (files) =>
        files.reduce(
          (sum, f) => sum + new TextEncoder().encode(f.content).length,
          0,
        ) <= 786432,
      'Limit combined files to 768 KiB.',
    ),
})
const entries = [conclusion, challenge, ask, progress] as const
export const recordFinding = z.strictObject({
  claimId,
  idempotencyKey: z.uuid().optional(),
  entry: z.discriminatedUnion('kind', [...entries, uploaded]),
})
export const finding = z.strictObject({
  findingId,
  ...byline,
  entry: z.discriminatedUnion('kind', [...entries, reproduction]),
})
