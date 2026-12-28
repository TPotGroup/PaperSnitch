import { reference } from '@papersnitch/contracts'
import type { Catalogue, Paper } from './data.ts'
import type { Filters } from './organisms/library-filters/index.tsx'

export function formatCitation(paper: Paper, page?: number, excerpt?: string) {
  const doi = paper.identifiers.find((item) => item.scheme === 'doi')?.value
  const pmc = paper.identifiers.find((item) => item.scheme === 'pmcid')?.value
  const source = doi
    ? 'https://doi.org/' + doi
    : pmc && 'https://pmc.ncbi.nlm.nih.gov/articles/' + pmc + '/'
  const title = /[.!?]$/.test(paper.title) ? paper.title : paper.title + '.'
  return [
    excerpt && '“' + excerpt + '”',
    paper.authors.length && paper.authors.join(', ') + '.',
    title,
    paper.journal && paper.journal + '.',
    paper.published && paper.published + '.',
    'PaperSnitch version ' + paper.versionId + '.',
    page && 'PDF page ' + String(page) + '.',
    source,
  ]
    .filter(Boolean)
    .join(' ')
}

export function isLocalAddress() {
  if (typeof window === 'undefined') return false
  const host = window.location.hostname
  return (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    /^127(?:\.\d+){3}$/.test(host) ||
    host === '[::1]' ||
    host === '0.0.0.0'
  )
}

export function searchContext(
  { title, year, yearTo, categoryId, tagIds, broaden }: Filters,
  catalogue?: Catalogue,
) {
  const id = reference.safeParse(title).data
  const terms = id
    ? 'Identifier ' + id
    : title &&
      'Search “' +
        title +
        '” in titles and authors' +
        (broaden ? ' and abstracts' : '')
  const category = catalogue?.categories.find((item) => item.id === categoryId)
  const tags = tagIds?.map(
    (tag) => catalogue?.tags.find((item) => item.id === tag)?.label ?? tag,
  )
  return (
    [
      terms,
      yearTo
        ? year
          ? 'Years ' + String(year) + '–' + String(yearTo)
          : 'Through ' + String(yearTo)
        : year && 'Year ' + String(year),
      categoryId && 'Category ' + (category?.label ?? categoryId),
      tags?.length && 'All tags ' + tags.join(', '),
    ]
      .filter(Boolean)
      .join(' · ') || 'All papers'
  )
}
