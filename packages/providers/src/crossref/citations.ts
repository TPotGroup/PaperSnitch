import { prepareCitations } from '@papersnitch/core'

function structuredEntry(item: Record<string, string>) {
  const fields = [
    item.author,
    item['article-title'],
    item['journal-title'],
    item['volume-title'],
    item['series-title'],
    item.year,
    item.volume && 'vol. ' + item.volume,
    item.issue && 'no. ' + item.issue,
    item['first-page'] && 'p. ' + item['first-page'],
    item.edition,
    item.isbn,
    item.issn,
    item['standards-body'],
    item['standard-designator'],
    item.component,
    item.DOI,
  ]
  return fields.filter(Boolean).join(', ')
}

export function workCitations(references: Record<string, string>[]) {
  return prepareCitations(
    references.map((item) => ({
      entry: item.unstructured || structuredEntry(item),
      dois: item.DOI ? [item.DOI] : [],
    })),
  )
}
