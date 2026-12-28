import {
  normalizeDoi,
  normalizeOrcid,
  type PaperSource,
  type RecordV1,
} from '@papersnitch/core'
import { fetchSource } from '../fetch-source.ts'
import { workCitations } from './citations.ts'
import { work, type CrossrefWork } from './schemas.ts'

export const crossref: PaperSource<CrossrefWork> = {
  async extract(ref) {
    const url = new URL(
      'https://api.crossref.org/works/' + encodeURIComponent(ref),
    )
    const response = await fetchSource(url)
    if (!response) return
    return {
      message: work.parse(await response.json()),
      sourceUrl: url.href,
      retrievedAt: new Date().toISOString(),
    }
  },
  transform({ message, sourceUrl, retrievedAt }) {
    const doi = normalizeDoi(message.DOI)
    if (!doi) throw Error('Invalid Crossref DOI')
    const title = message.title?.find(Boolean)
    const journal = message['container-title']?.find(Boolean)
    const published = message.published || message.issued
    const authors = message.author
      ?.map((a) => ({
        name: a.name || [a.given, a.family].filter(Boolean).join(' '),
        orcid: normalizeOrcid(a.ORCID ?? undefined),
      }))
      .filter(({ name }) => name)
    const record: RecordV1 = {
      source: 'crossref',
      sourceUrl,
      retrievedAt,
      recordId: doi,
      ids: { doi },
      terms: [],
      locations: [],
    }
    if (title) record.title = title
    if (journal) record.journal = journal
    if (published) record.published = published
    if (authors?.length) {
      record.authors = authors.map(({ name }) => name)
      if (authors.some(({ orcid }) => orcid))
        record.authorOrcids = authors.map(({ orcid }) => orcid)
    }
    if (message.reference) record.citations = workCitations(message.reference)
    return record
  },
}
