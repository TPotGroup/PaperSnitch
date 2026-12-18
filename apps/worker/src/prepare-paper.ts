import {
  checkDocument,
  mergeRecords,
  type DocumentHoldReason,
  type ImportRequest,
  type PaperSource,
  type RecordV1,
} from '@papersnitch/core'
import { downloadPdf, extractPages } from '@papersnitch/documents'
import { crossref, pmc } from '@papersnitch/providers'

type HoldReason =
  | DocumentHoldReason
  | 'missing-pdf'
  | 'missing-record'
  | 'conflicting-identifiers'

async function lookup<T>(source: PaperSource<T>, ref: string) {
  const raw = await source.extract(ref)
  return raw === undefined ? undefined : source.transform(raw)
}

export async function preparePaper(ref: ImportRequest['ref']) {
  const records: RecordV1[] = []
  const doi = ref.startsWith('10.')
  const article = await lookup(pmc, ref)
  if (article) records.push(article)
  const id = doi ? ref : article?.ids.doi
  if (id) {
    const work = await lookup(crossref, id)
    if (work) records.push(work)
  }
  const held = (reason: HoldReason) =>
    ({ status: 'held', reason, records }) as const
  if (!records.length) return held('missing-record')
  const paper = mergeRecords(ref, records)
  if (!paper) return held('conflicting-identifiers')
  const location = article?.locations[0]
  if (!location) return held('missing-pdf')
  const decision = checkDocument(location)
  if (decision !== 'eligible') return held(decision)
  const bytes = await downloadPdf(location.url)
  if (!bytes) return held('missing-pdf')
  return {
    status: 'ready',
    paper,
    location,
    document: await extractPages(bytes),
  } as const
}
