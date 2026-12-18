import { normalizeDoi, type CitationV1 } from './source-record.ts'

type SourceCitation = {
  entry: string
  referenceNumber?: string
  dois: string[]
}

export function prepareCitations(entries: SourceCitation[]): CitationV1[] {
  const citations: CitationV1[] = []
  for (const [entry, group] of Map.groupBy(entries, (item) => item.entry)) {
    if (!entry) continue
    const citation: CitationV1 = { entry }
    const targets = new Set<string>()
    for (const { referenceNumber, dois } of group) {
      if (referenceNumber) citation.referenceNumber ??= referenceNumber
      for (const value of dois) {
        const doi = normalizeDoi(value)
        if (doi) targets.add(doi)
      }
    }
    const [target] = targets
    if (targets.size === 1 && target) citation.doi = target
    citations.push(citation)
  }
  return citations
}
