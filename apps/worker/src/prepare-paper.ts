import { createHash } from 'node:crypto'
import { setTimeout } from 'node:timers/promises'
import {
  checkDocument,
  mergeRecords,
  type HeldImport,
  type ImportRequest,
  type PaperSource,
  type PreparedImport,
  type RecordV1,
} from '@papersnitch/core'
import {
  importsPaused,
  pauseProvider,
  takeProviderSlot,
  type Database,
} from '@papersnitch/db'
import { downloadPdf, extractPages } from '@papersnitch/documents'
import { crossref, pmc, ProviderDelay } from '@papersnitch/providers'

async function lookup<T>(
  db: Database | undefined,
  name: 'pmc' | 'crossref',
  source: PaperSource<T>,
  ref: string,
) {
  while (db && !(await takeProviderSlot(db, name))) {
    if (await importsPaused(db)) throw Error('Provider unavailable')
    await setTimeout(1000)
  }
  try {
    const raw = await source.extract(ref)
    return raw === undefined ? undefined : source.transform(raw)
  } catch (error) {
    if (db && error instanceof ProviderDelay)
      await pauseProvider(db, name, error.seconds)
    throw error
  }
}

export async function preparePaper(
  ref: ImportRequest['ref'],
  db?: Database,
): Promise<HeldImport | PreparedImport> {
  const records: RecordV1[] = []
  const held = (reason: HeldImport['reason']) =>
    ({ status: 'held', reason, records }) as const
  const article = await lookup(db, 'pmc', pmc, ref)
  if (article) records.push(article)
  if (article?.issue === 'conflicting-identifiers') return held(article.issue)
  const id = ref.startsWith('10.') ? ref : article?.ids.doi
  if (id) {
    const work = await lookup(db, 'crossref', crossref, id)
    if (work) records.push(work)
  }
  if (!records.length) return held('missing-record')
  const paper = mergeRecords(ref, records)
  if (!paper) return held('conflicting-identifiers')
  if (article?.issue) return held(article.issue)
  const location = article?.locations[0]
  if (!location) return held('missing-pdf')
  const decision = checkDocument(location)
  if (typeof decision === 'string') return held(decision)
  if (!paper.title) return held('missing-title')
  const bytes = await downloadPdf(location.url)
  if (!bytes) return held('missing-pdf')
  if (createHash('md5').update(bytes).digest('hex') !== location.expectedMd5)
    return held('unclear-version')
  const document = await extractPages(bytes)
  if (!document) return held('unreadable-pdf')
  return {
    status: 'ready',
    paper: { ...paper, title: paper.title },
    location: decision,
    document,
  } as const
}
