import type { RecordV1, SourceLocation } from '@papersnitch/core'
import { all, first } from './jats.ts'
import type { PmcArticle } from './schemas.ts'

const explicitCoverage =
  /^(?:this|the) article (?:and|including) all (?:images and other )?third[- ]party materials? (?:are|is) (?:licensed under|included in) (?:the )?(?:CC BY 4\.0|Creative Commons Attribution 4\.0 International(?: Licen[cs]e)?)\.?$/i
const creditLineCoverage =
  /(?:^|\. )The images or other third[- ]party material in this article are included in the article['’]s Creative Commons licen[cs]e, unless indicated otherwise in a credit line to the material\./i
// Standard journal grants for the whole article. Require the manifest and
// licence URL to agree as well, and inspect separate credits below.
const articleGrants = [
  /^This is an open-access article distributed under the terms of the Creative Commons Attribution License \(CC BY\)\. The use, distribution or reproduction in other forums is permitted, provided the original author\(s\) and the copyright owner\(s\) are credited and that the original publication in this journal is cited, in accordance with accepted academic practice\. No use, distribution or reproduction is permitted which does not comply with these terms\.$/i,
  /^This is an open access article distributed under the terms of the Creative Commons Attribution License \(https?:\/\/creativecommons\.org\/licenses\/by\/4\.0\/?\), which permits unrestricted reuse, distribution, and reproduction in any medium, provided the original work is properly cited\.$/i,
  /^(?:Licensee MDPI, Basel, Switzerland\. )?This article is an open access article distributed under the terms and conditions of the Creative Commons Attribution \(CC BY\) license(?: \(https?:\/\/creativecommons\.org\/licenses\/by\/4\.0\/?\))?\.$/i,
  /^This is an open access article under the CC BY license \(https?:\/\/creativecommons\.org\/licenses\/by\/4\.0\/?\)\.$/i,
]
const restriction =
  /\b(?:unless|except|excluding|excluded|not (?:included|covered|licensed)|all rights reserved|(?:used|reprinted|adapted|reproduced) (?:by |with )?permission|permission (?:is )?required|(?:reprinted|adapted|reproduced) from|courtesy of)\b/i

// An omitted illustration is not part of the PDF. Participant exclusions
// describe the sample. Still check the rest of the same caption for rights.
function restrictedCredit(credit: string) {
  const notice = credit
    .replace(/\s+/gu, ' ')
    .replace(/\bexcept for (?:gender|nationality) subgroup analysis\b/gi, '')
    .replace(/\btrainings not included in the main table\b/gi, '')
    .replace(/\bexcept that the following effects were non-significant\b/gi, '')
    .replace(
      /\bimages (?:that |which )?appeared in the experiments are not displayed here due to copyright issues\./gi,
      '',
    )
    .replace(
      /\bexcluding (?:\d+ )?(?:additional )?(?:participants|subjects|patients|session breaks)\b/gi,
      '',
    )
    .replace(
      /\b(?:participants|subjects|patients|non-exercisers) (?:who )?(?:had been|were|are) excluded(?=[.,;]| from (?:the )?(?:primary |final )?analys(?:is|es)\b)/gi,
      '',
    )
  return restriction.test(notice) || /©|\bcopyright\b/i.test(notice)
}

function coversMaterial(statement: string, notices: string, credited: boolean) {
  if (explicitCoverage.test(statement)) return !restriction.test(notices)
  if (articleGrants.some((grant) => grant.test(statement)))
    return (
      !credited &&
      !restriction.test(notices) &&
      !/\b(?:third[- ]party|separate licence|permission|noncommercial|no derivatives)\b/i.test(
        notices,
      )
    )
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
    (root.attributes['article-type'] === 'research-article' ||
      root.attributes['article-type'] === 'review-article') &&
    !!record.journal
  const attributed = ['attrib', 'credit'].flatMap((tag) =>
    all(root, tag)
      .map((node) => node.text.trim())
      .filter(Boolean),
  )
  const credits = ['caption', 'fn'].flatMap((tag) =>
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
      attributed.length > 0,
    ) &&
    ![...credits, ...attributed].some(restrictedCredit)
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
