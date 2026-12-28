import {
  normalizeDoi,
  normalizeOrcid,
  normalizeTerm,
  type RecordV1,
} from '@papersnitch/core'
import { abstractText } from './abstract-text.ts'
import { articleCitations } from './citations.ts'
import { all, first, text, type JatsNode } from './jats.ts'
import { documentLocation } from './location.ts'
import { objectChecksum } from './object-checksum.ts'
import type { PartialArticle, PmcArticle } from './schemas.ts'

function articleIdentifiers(
  meta: JatsNode,
  version: string,
  ids: RecordV1['ids'],
) {
  const values = (key: string) =>
    meta.children
      .filter(
        (n) => n.name === 'article-id' && n.attributes['pub-id-type'] === key,
      )
      .map((n) => n.text.trim())
  const pmcids = values('pmcid')
  if (pmcids.length !== 1 || pmcids[0] !== ids.pmcid)
    return 'conflicting-identifiers'
  const pmids = new Set(values('pmid'))
  const dois = new Set(
    [ids.doi, ...values('doi').map(normalizeDoi)].filter(Boolean),
  )
  if (pmids.size > 1 || dois.size > 1) return 'conflicting-identifiers'
  const versions = values('pmcid-ver')
  if (versions.length !== 1 || versions[0] !== version) return 'unclear-version'
  const [doi] = dois
  const [pmid] = pmids
  return { ...ids, ...(doi && { doi }), ...(pmid && { pmid }) }
}

function publicationDate(meta: JatsNode) {
  const date = first(meta, 'pub-date')
  const year = text(date, 'year')
  if (!year || !/^\d{4}$/.test(year)) return
  const month = text(date, 'month')
  if (!month || !/^(?:0?[1-9]|1[0-2])$/.test(month)) return year
  const published = year + '-' + month.padStart(2, '0')
  const day = text(date, 'day')
  if (!day || !/^(?:0?[1-9]|[12]\d|3[01])$/.test(day)) return published
  return published + '-' + day.padStart(2, '0')
}

export function transformArticle(raw: PmcArticle | PartialArticle): RecordV1 {
  const { info, sourceUrl, retrievedAt } = raw
  const metadataDoi = raw.conversionDoi ?? normalizeDoi(info.doi ?? '')
  const record: RecordV1 = {
    source: 'pmc',
    recordId: info.pmcid,
    sourceUrl,
    retrievedAt,
    ids: { pmcid: info.pmcid, ...(metadataDoi && { doi: metadataDoi }) },
    terms: [],
    locations: [],
  }
  if ('title' in info && info.title) record.title = info.title
  if ('issue' in raw) return { ...record, issue: raw.issue }
  const { root } = raw
  const front = root.children.find((node) => node.name === 'front')
  const meta = first(front, 'article-meta')
  if (!meta) throw Error('Missing article metadata')
  const ids = articleIdentifiers(meta, raw.version, record.ids)
  if (typeof ids === 'string') return { ...record, issue: ids }
  record.ids = ids
  const title = text(meta, 'article-title')
  const journal = text(front, 'journal-title')
  const summary = first(meta, 'abstract')
  const abstract = summary && abstractText(summary).trim().replace(/\s+/gu, ' ')
  const published = publicationDate(meta)
  const citations = articleCitations(root)
  const authors = all(meta, 'contrib')
    .filter((n) => n.attributes['contrib-type'] === 'author')
    .map((n) => ({
      name:
        text(n, 'collab') ||
        [text(n, 'given-names'), text(n, 'surname')].filter(Boolean).join(' '),
      orcid: normalizeOrcid(
        n.children.find(
          (id) =>
            id.name === 'contrib-id' &&
            id.attributes['contrib-id-type'] === 'orcid',
        )?.text,
      ),
    }))
    .filter(({ name }) => name)
  if (title) record.title = title
  if (journal) record.journal = journal
  if (abstract) record.abstract = abstract
  if (published) record.published = published
  if (citations) record.citations = citations
  if (authors.length) {
    record.authors = authors.map(({ name }) => name)
    if (authors.some(({ orcid }) => orcid))
      record.authorOrcids = authors.map(({ orcid }) => orcid)
  }
  const keywordKeys = new Set<string>()
  for (const { text: originalLabel } of all(meta, 'kwd')) {
    const key = normalizeTerm(originalLabel)
    if (!key || keywordKeys.has(key)) continue
    keywordKeys.add(key)
    record.terms.push({ vocabulary: 'keyword', key, originalLabel })
  }
  if (raw.info.pdf_url) {
    const checksum = objectChecksum(raw.info.pdf_url, raw.version, 'pdf')
    if (checksum) record.locations.push(documentLocation(raw, record, checksum))
    else record.issue = 'unclear-version'
  }
  return record
}
