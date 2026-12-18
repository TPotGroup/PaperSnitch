import {
  normalizeDoi,
  type PaperSource,
  type RecordV1,
} from '@papersnitch/core'
import { fetchSource } from '../fetch-source.ts'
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
    const record: RecordV1 = {
      source: 'crossref',
      sourceUrl,
      retrievedAt,
      recordId: doi,
      ids: { doi },
      terms: [],
      locations: [],
    }
    const title = message.title?.find(Boolean)
    const journal = message['container-title']?.find(Boolean)
    const authors = message.author
      ?.map((a) => a.name || [a.given, a.family].filter(Boolean).join(' '))
      .filter(Boolean)
    const date = message.published || message.issued
    if (title) record.title = title
    if (journal) record.journal = journal
    if (authors?.length) record.authors = authors
    if (date) record.published = date
    if (message.reference)
      record.citations = message.reference.map((item) => {
        const target =
          typeof item.DOI === 'string' ? normalizeDoi(item.DOI) : undefined
        const entry =
          typeof item.unstructured === 'string' && item.unstructured.trim()
            ? item.unstructured
            : JSON.stringify(item)
        return { entry, ...(target && { doi: target }) }
      })
    return record
  },
}
