import type { DocumentHoldReason } from './check-document.ts'
import type { ResolvedPaper } from './merge-records.ts'
import type { RecordV1, SourceLocation } from './source-record.ts'

export type HeldImport = {
  status: 'held'
  reason:
    | DocumentHoldReason
    | 'missing-pdf'
    | 'missing-record'
    | 'missing-title'
    | 'unreadable-pdf'
    | NonNullable<RecordV1['issue']>
  records: RecordV1[]
}

export type PreparedImport = {
  status: 'ready'
  paper: ResolvedPaper & { title: string }
  location: SourceLocation & { licence: string }
  document: {
    bytes: Uint8Array
    sha256: string
    pages: { pageNumber: number; text: string }[]
  }
}

export function newerPmcVersion(
  { paper, location }: PreparedImport,
  prior: (string | null)[],
) {
  const number = (version: string | null) => {
    const [id, revision] = version?.split('.') ?? []
    return id && id === paper.ids.pmcid ? Number(revision) : NaN
  }
  const next = number(location.version)
  return prior.length > 0 && prior.every((version) => number(version) < next)
}
