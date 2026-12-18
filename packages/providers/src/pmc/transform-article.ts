import { normalizeDoi, normalizeTerm, type RecordV1 } from '@papersnitch/core'
import { all, first, text } from './jats.ts'
import { documentLocation } from './location.ts'
import type { PmcArticle } from './schemas.ts'

export function transformArticle(raw: PmcArticle) {
  const { root, info, sourceUrl, retrievedAt } = raw
  const front = root.children.find((node) => node.name === 'front')
  const meta = first(front, 'article-meta')
  if (!meta) throw Error('Missing article metadata')
  const ids = all(meta, 'article-id')
  const identifier = (key: string) => {
    const values = ids
      .filter((n) => n.attributes['pub-id-type'] === key)
      .map((n) => n.text.trim())
    if (new Set(values).size > 1) throw Error('Ambiguous PMC identifier')
    return values[0]
  }
  const pmcid = identifier('pmcid')
  const pmid = identifier('pmid')
  if (!pmcid) throw Error('Missing PMCID')
  const versions = ids.filter(
    (n) => n.attributes['pub-id-type'] === 'pmcid-ver',
  )
  const sameVersion =
    pmcid === info.pmcid &&
    raw.version === info.pmcid + '.' + String(info.version) &&
    versions.length === 1 &&
    raw.version === versions[0]?.text.trim()
  const metadataDoi =
    sameVersion && info.doi ? normalizeDoi(info.doi) : undefined
  const articleDoi = identifier('doi')
  const doi = articleDoi ? normalizeDoi(articleDoi) : metadataDoi
  const matchingMetadata =
    sameVersion && (!info.doi || (!!metadataDoi && metadataDoi === doi))
  const record: RecordV1 = {
    source: 'pmc',
    recordId: pmcid,
    sourceUrl,
    retrievedAt,
    ids: { pmcid, ...(doi && { doi }), ...(pmid && { pmid }) },
    terms: [],
    locations: [],
  }
  const title = text(meta, 'article-title')
  const journal = text(front, 'journal-title')
  const abstract = text(meta, 'abstract')
  const authors = all(meta, 'contrib')
    .filter((n) => n.attributes['contrib-type'] === 'author')
    .map(
      (n) =>
        text(n, 'collab') ||
        [text(n, 'given-names'), text(n, 'surname')].filter(Boolean).join(' '),
    )
    .filter(Boolean)
  const date = first(meta, 'pub-date')
  const year = text(date, 'year')
  const month = text(date, 'month')
  const day = text(date, 'day')
  if (year && /^\d{4}$/.test(year)) {
    record.published = year
    if (month && /^(?:0?[1-9]|1[0-2])$/.test(month)) {
      record.published += '-' + month.padStart(2, '0')
      if (day && /^(?:0?[1-9]|[12]\d|3[01])$/.test(day))
        record.published += '-' + day.padStart(2, '0')
    }
  }
  if (title) record.title = title
  if (journal) record.journal = journal
  if (abstract) record.abstract = abstract
  if (authors.length) record.authors = authors
  const keywordKeys = new Set<string>()
  for (const { text: originalLabel } of all(meta, 'kwd')) {
    const key = normalizeTerm(originalLabel)
    if (!key || keywordKeys.has(key)) continue
    keywordKeys.add(key)
    record.terms.push({ vocabulary: 'keyword', key, originalLabel })
  }
  const lists = all(first(root, 'back'), 'ref-list')
  if (lists.length)
    record.citations = lists.flatMap((list) =>
      all(list, 'ref').flatMap((ref) => {
        const entry = ref.text.trim()
        const referenceNumber = text(ref, 'label')
        const target = normalizeDoi(
          all(ref, 'pub-id')
            .find((n) => n.attributes['pub-id-type'] === 'doi')
            ?.text.trim() ?? '',
        )
        return entry
          ? [
              {
                entry,
                ...(referenceNumber && { referenceNumber }),
                ...(target && { doi: target }),
              },
            ]
          : []
      }),
    )
  if (info.pdf_url)
    record.locations.push(documentLocation(raw, record, matchingMetadata))
  return record
}
