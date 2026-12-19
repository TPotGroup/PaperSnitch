import { Buffer } from 'node:buffer'
import { createHash } from 'node:crypto'
import { bytes, object, providerFetch, xml } from '../fixtures/providers.mjs'

const version = 'PMC123.3'
const key = object.replaceAll('PMC123.2', version)
const article = xml.replaceAll('PMC123.2', version)
const pdf = Buffer.from(
  bytes.toString('latin1').replace('4 0 R 6 0 R 8 0 R', '8 0 R 6 0 R 4 0 R'),
  'latin1',
)
const checksum = (file) => createHash('md5').update(file).digest('hex')
const revised = providerFetch({
  article,
  versions: [{ pmcid: version, current: true }],
  metadata: {
    version: 3,
    xml_url: key + '.xml?md5=' + checksum(article),
    pdf_url: key + '.pdf?md5=' + checksum(pdf),
  },
  pdf: new globalThis.Response(pdf),
})
globalThis.fetch = (url, options) =>
  revised(new globalThis.URL(url.href.replaceAll(version, 'PMC123.2')), options)
