import { parse } from 'parse5'

const origin = 'https://strangemodels.com'
const path = '/cancer/'

function attribute(node, key) {
  return node.attrs?.find(({ name }) => name === key)?.value
}

function* elements(node, tag) {
  if (node.tagName === tag) yield node
  for (const child of node.childNodes ?? []) yield* elements(child, tag)
}

function paper(source) {
  const links = [...elements(source, 'a')]
  const citation = links.find((link) =>
    attribute(link, 'href')?.startsWith('https://doi.org/10.'),
  )
  if (!citation) throw Error('Missing Strange Models DOI')
  const doi = attribute(citation, 'href').slice('https://doi.org/'.length)
  const pmcid = links
    .map(
      (link) =>
        attribute(link, 'href')?.match(
          /^https:\/\/pmc\.ncbi\.nlm\.nih\.gov\/articles\/(PMC\d+)\//,
        )?.[1],
    )
    .find(Boolean)
  return { title: citation.childNodes[0]?.value?.trim() || doi, doi, pmcid }
}

export const strangeModels = {
  id: 'strange-models',
  name: 'Strange Models',
  methodology: origin + path,
  origin,
  path,
  parse(html) {
    const page = parse(html)
    const date = attribute([...elements(page, 'time')][0] ?? {}, 'datetime')
    const findings = []
    // Inline comparisons repeat entries from the complete gallery.
    for (const slide of elements(page, 'template')) {
      const id = attribute(slide, 'data-item')
      if (!/^gallery-\d+$/.test(id)) continue
      const sources = [...elements(slide.content, 'span')].find(
        (node) => attribute(node, 'class') === 'sources',
      )
      const papers = sources?.childNodes
        .filter((node) => node.tagName === 'span')
        .map(paper)
      if (papers?.length !== 2)
        throw Error('Incomplete Strange Models comparison ' + id)
      findings.push({
        id,
        url: origin + path + '#comparison-' + id,
        title:
          'Image comparison: ' + papers.map((item) => item.title).join(' and '),
        papers,
        publishedAt: date ? date + 'T00:00:00Z' : undefined,
      })
    }
    if (!findings.length) throw Error('Missing Strange Models gallery')
    return findings
  },
}
