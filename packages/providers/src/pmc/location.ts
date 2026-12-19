import type { RecordV1, SourceLocation } from '@papersnitch/core'
import { all, first } from './jats.ts'
import type { PmcArticle } from './schemas.ts'

const explicitCoverage =
  /^(?:this|the) article (?:and|including) all (?:images and other )?third[- ]party materials? (?:are|is) (?:licensed under|included in) (?:the )?(?:CC BY 4\.0|Creative Commons Attribution 4\.0 International(?: Licen[cs]e)?)\.?$/i
const creditLineCoverage =
  /(?:^|\. )The images or other third[- ]party material in this article are included in the article['’]s Creative Commons licen[cs]e, unless indicated otherwise in a credit line to the material\./i
const restriction =
  /\b(?:unless|except|excluding|excluded|not (?:included|covered|licensed)|all rights reserved|(?:used|reprinted|adapted|reproduced) (?:by |with )?permission|permission (?:is )?required|(?:reprinted|adapted|reproduced) from|courtesy of)\b/i

function coversMaterial(statement: string, notices: string) {
  if (explicitCoverage.test(statement)) return !restriction.test(notices)
  if (!creditLineCoverage.test(statement)) return false
  const remainder = notices
    .replace(creditLineCoverage, ' ')
    .replace(
      /If material is not included in the article['’]s Creative Commons licen[cs]e and your intended use/i,
      '',
    )
    .replace(/unless otherwise stated in a credit line to the data\./i, '')
  return !restriction.test(remainder)
}

export function documentLocation(
  { root, info, version, sourceUrl }: PmcArticle,
  record: RecordV1,
  expectedMd5: string,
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
  const paragraphs = all(license, 'license-p')
  const notices =
    permissions?.children
      .flatMap((n) => (n === license && paragraphs.length ? paragraphs : [n]))
      .map((n) => n.text.trim().replace(/^Open Access\s*/, 'Open Access '))
      .filter(Boolean) ?? []
  const journalOriginal =
    !info.is_manuscript &&
    !info.is_historical_ocr &&
    root.attributes['article-type'] === 'research-article' &&
    !!record.journal
  const credits = ['caption', 'attrib', 'fn', 'credit'].flatMap((tag) =>
    all(root, tag).map((n) => n.text),
  )
  const includesAllMaterial =
    info.license_code === 'CC BY' &&
    all(root, 'license').length === 1 &&
    all(root, 'permissions').length === 1 &&
    coversMaterial(
      paragraphs
        .map((p) => p.text)
        .join(' ')
        .trim()
        .replace(/\s+/gu, ' '),
      permissions?.text.replace(/\s+/gu, ' ') ?? '',
    ) &&
    !credits.some(
      (credit) => restriction.test(credit) || /©|\bcopyright\b/i.test(credit),
    )
  return {
    version,
    expectedMd5,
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
