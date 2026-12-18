import type { PaperSource } from '@papersnitch/core'
import { archive, fetchSource } from '../fetch-source.ts'
import { article } from './jats.ts'
import { conversion, metadata, type PmcArticle } from './schemas.ts'
import { transformArticle } from './transform-article.ts'

export const pmc: PaperSource<PmcArticle> = {
  async extract(ref) {
    const url = new URL(
      'https://pmc.ncbi.nlm.nih.gov/tools/idconv/api/v1/articles/',
    )
    url.search = new URLSearchParams({
      ids: ref,
      format: 'json',
      versions: 'yes',
      tool: 'PaperSnitch',
    }).toString()
    const response = await fetchSource(url)
    if (!response) return
    const [match] = conversion.parse(await response.json()).records
    if ('errmsg' in match) {
      if (match.errmsg === 'Identifier not found in PMC') return
      throw Error('PMC conversion failed: ' + match.errmsg)
    }
    const versions = match.versions.filter((v) => v.current)
    const version = versions[0]?.pmcid
    if (
      !version ||
      versions.length !== 1 ||
      !version.startsWith(match.pmcid + '.')
    )
      throw Error('Invalid current PMC version')
    const base = archive + '/' + version + '/' + version
    const manifest = await fetchSource(new URL(base + '.json'))
    if (!manifest) return
    const info = metadata.parse(await manifest.json())
    const sourceUrl = base + '.xml'
    const xml = await fetchSource(new URL(sourceUrl))
    if (!xml) return
    return {
      root: article(await xml.text()),
      version,
      sourceUrl,
      info,
      retrievedAt: new Date().toISOString(),
    }
  },
  transform: transformArticle,
}
