import { createHash } from 'node:crypto'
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
  | 'unreadable-pdf'
  | NonNullable<RecordV1['issue']>

async function lookup<T>(source: PaperSource<T>, ref: string) {
  const raw = await source.extract(ref)
  return raw === undefined ? undefined : source.transform(raw)
}

export async function preparePaper(ref: ImportRequest['ref']) {
  const records: RecordV1[] = []
  const held = (reason: HoldReason) =>
    ({ status: 'held', reason, records }) as const
  const article = await lookup(pmc, ref)
  if (article) records.push(article)
  if (article?.issue === 'conflicting-identifiers') return held(article.issue)
  const id = ref.startsWith('10.') ? ref : article?.ids.doi
  if (id) {
    const work = await lookup(crossref, id)
    if (work) records.push(work)
  }
  if (!records.length) return held('missing-record')
  const paper = mergeRecords(ref, records)
  if (!paper) return held('conflicting-identifiers')
  if (article?.issue) return held(article.issue)
  const location = article?.locations[0]
  if (!location) return held('missing-pdf')
  const decision = checkDocument(location)
  if (decision !== 'eligible') return held(decision)
  const bytes = await downloadPdf(location.url)
  if (!bytes) return held('missing-pdf')
  if (createHash('md5').update(bytes).digest('hex') !== location.expectedMd5)
    return held('unclear-version')
  const document = await extractPages(bytes)
  if (!document) return held('unreadable-pdf')
  return {
    status: 'ready',
    paper,
    location,
    document,
  } as const
}
