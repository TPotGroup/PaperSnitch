import type { RecordV1 } from './source-record.ts'

const fields = ['title', 'authors', 'published', 'journal', 'abstract'] as const
type Field = (typeof fields)[number]
export type ResolvedPaper = Pick<RecordV1, Field | 'ids' | 'authorOrcids'> & {
  records: RecordV1[]
  provenance: Partial<Record<Field, Pick<RecordV1, 'source' | 'recordId'>>>
}

export function mergeRecords(
  ref: string,
  records: RecordV1[],
): ResolvedPaper | undefined {
  const paper: ResolvedPaper = { records, ids: {}, provenance: {} }
  const identifiers: Record<string, string | undefined> = paper.ids
  for (const { ids } of records) {
    let linked = false
    for (const [scheme, id] of Object.entries(ids)) {
      const existing = identifiers[scheme]
      if (existing && existing !== id) return
      if (existing === id || id === ref) linked = true
    }
    if (!linked) return
    Object.assign(paper.ids, ids)
  }
  for (const field of fields) {
    const preferred = field === 'abstract' ? 'pmc' : 'crossref'
    const record =
      records.find((r) => r.source === preferred && r[field]) ??
      records.find((r) => r[field])
    if (!record) continue
    Object.assign(paper, { [field]: record[field] })
    if (field === 'authors' && record.authorOrcids)
      paper.authorOrcids = record.authorOrcids
    paper.provenance[field] = {
      source: record.source,
      recordId: record.recordId,
    }
  }
  return paper
}
