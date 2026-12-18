import {
  normalizeDoi,
  type RecordV1,
  type SourceLocation,
} from '@papersnitch/core'
import { all, first } from './jats.ts'
import type { PmcArticle } from './schemas.ts'

const explicitCoverage =
  /^(?:this|the) article (?:and|including) all (?:images and other )?third[- ]party materials? (?:are|is) (?:licensed under|included in) (?:the )?(?:CC BY 4\.0|Creative Commons Attribution 4\.0 International(?: Licen[cs]e)?)\.?$/i
const restriction =
  /\b(?:unless|except|excluding|excluded|not included|all rights reserved|(?:used|reprinted|adapted|reproduced) (?:by|with) permission|permission (?:is )?required)\b/i

export function documentLocation(
  { root, info, version, sourceUrl }: PmcArticle,
  record: RecordV1,
): SourceLocation {
  const meta = first(first(root, 'front'), 'article-meta')
  const permissions = meta?.children.find((n) => n.name === 'permissions')
  const license = permissions?.children.find((n) => n.name === 'license')
  const links = new Set(
    [
      license?.attributes['xlink:href'],
      ...all(license, 'ali:license_ref').map((n) => n.text.trim()),
    ].filter(Boolean),
  )
  const licence = links.size === 1 ? [...links][0] : undefined
  const notices =
    permissions?.children.map((n) => n.text.trim()).filter(Boolean) ?? []
  const versions = all(meta, 'article-id').filter(
    (n) => n.attributes['pub-id-type'] === 'pmcid-ver',
  )
  const journalOriginal =
    !info.is_manuscript &&
    !info.is_historical_ocr &&
    root.attributes['article-type'] === 'research-article' &&
    !!record.journal &&
    versions.length === 1 &&
    version === versions[0]?.text.trim() &&
    version === info.pmcid + '.' + String(info.version) &&
    record.recordId === info.pmcid &&
    (!info.doi ||
      (!!record.ids.doi && normalizeDoi(info.doi) === record.ids.doi)) &&
    info.pdf_url?.split('?')[0] ===
      's3://pmc-oa-opendata/' + version + '/' + version + '.pdf'
  const paragraphs = all(license, 'license-p')
  const includesAllMaterial =
    info.license_code === 'CC BY' &&
    all(root, 'license').length === 1 &&
    all(root, 'permissions').length === 1 &&
    paragraphs.length === 1 &&
    explicitCoverage.test(
      paragraphs[0]?.text.trim().replace(/\s+/gu, ' ') ?? '',
    ) &&
    !restriction.test(
      [
        permissions?.text,
        ...['caption', 'attrib', 'fn', 'credit'].flatMap((tag) =>
          all(root, tag).map((n) => n.text),
        ),
      ].join(' '),
    )
  return {
    version,
    journalOriginal,
    includesAllMaterial,
    url: sourceUrl.replace(/\.xml$/, '.pdf'),
    evidenceUrl: sourceUrl,
    attribution:
      record.authors && record.title
        ? [
            record.authors.join(', '),
            record.title,
            record.journal,
            sourceUrl,
          ].join('. ')
        : '',
    notices,
    ...(licence && { licence }),
  }
}
