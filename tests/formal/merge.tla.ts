import { mergeRecords } from '../../packages/core/src/papers/merge-records.ts'

let doi!: '10.1000/a' | '10.1000/b'
let title!: boolean
let abstract!: boolean
let pmcTitle!: boolean
export function sourceAndIdentity() {
  const common = {
    sourceUrl: 'https://example.org',
    retrievedAt: '2026-01-01',
    terms: [],
    locations: [],
  }
  const x = mergeRecords('PMC1', [
    {
      ...common,
      source: 'pmc',
      recordId: 'p',
      ids: { pmcid: 'PMC1', doi: '10.1000/a' },
      title: pmcTitle ? 'P' : '',
      abstract: abstract ? 'summary' : '',
    },
    {
      ...common,
      source: 'crossref',
      recordId: 'c',
      ids: { doi },
      title: title ? 'C' : '',
      abstract: 'other',
    },
  ])
  if (doi !== '10.1000/a') return x === undefined
  return (
    !!x &&
    x.title === (title ? 'C' : pmcTitle ? 'P' : undefined) &&
    x.provenance.title?.recordId ===
      (title ? 'c' : pmcTitle ? 'p' : undefined) &&
    x.abstract === (abstract ? 'summary' : 'other') &&
    x.provenance.abstract?.recordId === (abstract ? 'p' : 'c')
  )
}
