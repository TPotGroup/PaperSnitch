import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'

const { URL, Response } = globalThis

const fixture = (path) =>
  readFileSync(new URL('../fixtures/' + path, import.meta.url))
export const xml = fixture('pmc/article.xml').toString()
export const work = fixture('crossref/work.json')
export const bytes = fixture('documents/permitted.pdf')
export const base = 'https://pmc-oa-opendata.s3.amazonaws.com/PMC123.2/PMC123.2'
export const object = 's3://pmc-oa-opendata/PMC123.2/PMC123.2'
export const pdfMd5 = '3c681ede0b95d1ec7faf3b3c1021e207'
export function providerFetch({
  article = xml,
  doi = '10.1234/study',
  pdf,
  reference = 'PMC123',
  metadata = {},
  versions = [
    { pmcid: 'PMC123.1', current: false },
    { pmcid: 'PMC123.2', current: true },
  ],
  conversionError,
  conversionDoi = '10.1234/study',
  crossrefWork = work,
} = {}) {
  return async (url, options) => {
    assert.equal(options.redirect, 'error')
    if (
      url.origin === 'https://pmc.ncbi.nlm.nih.gov' &&
      url.pathname === '/tools/idconv/api/v1/articles/'
    ) {
      assert.equal(url.searchParams.get('ids'), reference)
      return Response.json({
        status: 'ok',
        records: conversionError
          ? [{ status: 'error', errmsg: conversionError }]
          : [
              {
                pmcid: 'PMC123',
                doi: conversionDoi ?? undefined,
                versions,
              },
            ],
      })
    }
    if (url.href === base + '.json') {
      if (metadata === null) return new Response(null, { status: 404 })
      const xmlMd5 = createHash('md5')
        .update(article ?? xml)
        .digest('hex')
      return Response.json({
        pmcid: 'PMC123',
        version: 2,
        doi: '10.1234/study',
        is_manuscript: false,
        is_historical_ocr: false,
        license_code: 'CC BY',
        title: 'PMC manifest title',
        xml_url: object + '.xml?md5=' + xmlMd5,
        pdf_url: object + '.pdf?md5=' + pdfMd5,
        ...metadata,
      })
    }
    if (url.href === base + '.xml')
      return new Response(article, { status: article === null ? 404 : 200 })
    if (url.href === 'https://api.crossref.org/works/10.1234%2Fstudy')
      return new Response(crossrefWork.toString().replace('10.1234/study', doi))
    if (url.href === base + '.pdf' && pdf) return pdf
    throw Error('Unexpected download ' + url.href)
  }
}
