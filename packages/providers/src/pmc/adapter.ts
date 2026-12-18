import { createHash } from 'node:crypto'
import { normalizeDoi, type PaperSource } from '@papersnitch/core'
import { archive, fetchSource } from '../fetch-source.ts'
import { article } from './jats.ts'
import { objectChecksum } from './object-checksum.ts'
import {
  conversion,
  metadata,
  type PartialArticle,
  type PmcArticle,
} from './schemas.ts'
import { transformArticle } from './transform-article.ts'

export const pmc: PaperSource<PmcArticle | PartialArticle> = {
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
    const retrievedAt = new Date().toISOString()
    const conversionDoi = normalizeDoi(match.doi ?? '')
    const partial = {
      info: match,
      sourceUrl: url.href,
      retrievedAt,
      conversionDoi,
    }
    if (
      ref.startsWith('PMC')
        ? match.pmcid !== ref
        : match.doi && conversionDoi !== ref
    )
      return { ...partial, issue: 'conflicting-identifiers' }
    const versions = match.versions.filter((v) => v.current)
    const version = versions[0]?.pmcid
    if (
      !version ||
      versions.length !== 1 ||
      !version.startsWith(match.pmcid + '.')
    )
      return { ...partial, issue: 'unclear-version' }
    const base = archive + '/' + version + '/' + version
    const manifestUrl = new URL(base + '.json')
    const manifest = await fetchSource(manifestUrl)
    if (!manifest) return { ...partial, issue: 'missing-evidence' }
    const info = metadata.parse(await manifest.json())
    if (
      info.pmcid !== match.pmcid ||
      version !== info.pmcid + '.' + String(info.version)
    )
      return { ...partial, issue: 'unclear-version' }
    if (info.doi && conversionDoi && normalizeDoi(info.doi) !== conversionDoi)
      return { ...partial, issue: 'conflicting-identifiers' }
    const evidence = {
      info,
      sourceUrl: manifestUrl.href,
      retrievedAt,
      conversionDoi,
    }
    const expected = objectChecksum(info.xml_url, version, 'xml')
    if (!expected) return { ...evidence, issue: 'unclear-version' }
    const sourceUrl = base + '.xml'
    const xml = await fetchSource(new URL(sourceUrl))
    if (!xml) return { ...evidence, issue: 'missing-evidence' }
    const bytes = new Uint8Array(await xml.arrayBuffer())
    if (createHash('md5').update(bytes).digest('hex') !== expected)
      return { ...evidence, issue: 'unclear-version' }
    return {
      root: article(new TextDecoder('utf-8', { fatal: true }).decode(bytes)),
      version,
      conversionDoi,
      sourceUrl,
      info,
      retrievedAt,
    }
  },
  transform: transformArticle,
}
