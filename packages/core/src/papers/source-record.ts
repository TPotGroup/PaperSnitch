import { orcidId, reference, type paperSourceId } from '@papersnitch/contracts'

export function normalizeOrcid(value?: string) {
  return (
    orcidId.safeParse(
      value
        ?.trim()
        .replace(/^https?:\/\/orcid\.org\//i, '')
        .toUpperCase(),
    ).data ?? null
  )
}

export function normalizeDoi(value: string) {
  const result = reference.safeParse(value)
  return result.success && result.data.startsWith('10.')
    ? result.data
    : undefined
}

export type SourceLocation = {
  url: string
  expectedMd5: string
  version: string
  journalOriginal: boolean
  licence?: string
  evidenceUrl: string
  attribution: string
  notices: string[]
  includesAllMaterial: boolean
}

export type CitationV1 = {
  entry: string
  referenceNumber?: string
  doi?: string
  sourcePage?: number
}
export type RecordV1 = {
  source: ReturnType<typeof paperSourceId.parse>
  recordId: string
  issue?: 'missing-evidence' | 'unclear-version' | 'conflicting-identifiers'
  sourceUrl: string
  retrievedAt: string
  ids: Partial<Record<'doi' | 'pmcid' | 'pmid' | 'arxiv' | 'openalex', string>>
  title?: string
  authors?: string[]
  authorOrcids?: (string | null)[]
  published?: string
  journal?: string
  abstract?: string
  citations?: CitationV1[]
  terms: { vocabulary: string; key: string; originalLabel: string }[]
  locations: SourceLocation[]
}

export interface PaperSource<Raw> {
  extract(ref: string): Promise<Raw | undefined>
  transform(raw: Raw): RecordV1
}
