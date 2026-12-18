import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { preparePaper } from '../../apps/worker/src/prepare-paper.ts'

const { URL, Response } = globalThis

const fixture = (path) =>
  readFileSync(new URL('../fixtures/' + path, import.meta.url))
const xml = fixture('pmc/article.xml').toString()
const work = fixture('crossref/work.json')
const bytes = fixture('documents/permitted.pdf')
const base = 'https://pmc-oa-opendata.s3.amazonaws.com/PMC123.2/PMC123.2'
const object = 's3://pmc-oa-opendata/PMC123.2/PMC123.2'
const pdfMd5 = '3c681ede0b95d1ec7faf3b3c1021e207'
function sources(
  t,
  {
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
  } = {},
) {
  t.mock.method(globalThis, 'fetch', async (url, options) => {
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
  })
}

for (const reference of ['PMC123', '10.1234/study']) {
  test('prepare attributed pages from ' + reference, async (t) => {
    sources(t, { reference, pdf: new Response(bytes) })
    const result = await preparePaper(reference)
    assert.equal(result.status, 'ready')
    const { paper, document, location } = result
    assert.deepEqual(paper.ids, { pmcid: 'PMC123', doi: '10.1234/study' })
    assert.equal(paper.title, 'A study of memory')
    assert.deepEqual(paper.provenance.title, {
      source: 'crossref',
      recordId: '10.1234/study',
    })
    assert.equal(paper.provenance.journal.source, 'pmc')
    assert.equal(paper.published, '1998-04-02')
    assert.equal(paper.abstract, 'Results from a memory study.')
    const [article, crossref] = paper.records
    assert.equal(article.title, 'Memory study')
    assert.deepEqual(article.terms, [
      {
        vocabulary: 'keyword',
        key: 'machine learning',
        originalLabel: 'Machine   Learning',
      },
      {
        vocabulary: 'keyword',
        key: 'unmapped strasse',
        originalLabel: 'Unmapped Straße',
      },
    ])
    assert.deepEqual(article.citations, [
      {
        referenceNumber: '1',
        entry: 'Early work. 10.1234/Early',
        doi: '10.1234/early',
      },
      { referenceNumber: '2', entry: 'An unresolved source' },
      { referenceNumber: '3', entry: 'Follow-up Journal 1999' },
      { referenceNumber: '4', entry: 'Two targets. 10.1234/A 10.1234/B' },
    ])
    assert.deepEqual(crossref.citations, [
      { entry: 'An unresolved source' },
      {
        entry: 'Cell, 1996, vol. 85, p. 299, 10.1234/Early',
        doi: '10.1234/early',
      },
      { entry: 'Repeated entry', doi: '10.1234/later' },
      { entry: 'Conflicting targets' },
    ])
    assert.equal(location.evidenceUrl, base + '.xml')
    assert.match(location.attribution, /Alex Smith/)
    assert.equal(
      document.sha256,
      'c16265bc2847cda65f154f7e78e0a57fb1929974330b17aa0a191671d4df5e80',
    )
    assert.deepEqual(document.bytes, new Uint8Array(bytes))
    assert.deepEqual(document.pages, [
      { pageNumber: 1, text: 'Introduction' },
      { pageNumber: 2, text: '' },
      { pageNumber: 3, text: 'Results' },
    ])
  })
}

for (const [name, options, reason] of [
  [
    'missing rights',
    { article: xml.replace(/<permissions>.*?<\/permissions>/s, '') },
    'missing-or-unsupported-licence',
  ],
  [
    'unclear scope',
    { article: xml.replace(' and all third-party material', '') },
    'unclear-exclusions',
  ],
  [
    'a separate credit restriction',
    {
      article: xml.replace(
        '</front>',
        '</front><body><fig><caption>Used with permission.</caption></fig></body>',
      ),
    },
    'unclear-exclusions',
  ],
  [
    'other version',
    { metadata: { pdf_url: 's3://pmc-oa-opendata/PMC123.1/PMC123.1.pdf' } },
    'unclear-version',
  ],
  ['missing PMC manifest', { metadata: null }, 'missing-evidence'],
  ['missing PMC XML', { article: null }, 'missing-evidence'],
  [
    'ambiguous current version',
    {
      versions: [
        { pmcid: 'PMC123.1', current: true },
        { pmcid: 'PMC123.2', current: true },
      ],
    },
    'unclear-version',
  ],
  [
    'changed XML',
    { metadata: { xml_url: object + '.xml?md5=' + '0'.repeat(32) } },
    'unclear-version',
  ],
  ['changed PDF', { pdf: new Response('changed') }, 'unclear-version'],
  [
    'unreadable PDF',
    {
      metadata: {
        pdf_url: object + '.pdf?md5=d41d8cd98f00b204e9800998ecf8427e',
      },
      pdf: new Response(''),
    },
    'unreadable-pdf',
  ],
  [
    'unapproved PDF destination',
    { metadata: { pdf_url: 'https://example.org/PMC123.2.pdf?md5=' + pdfMd5 } },
    'unclear-version',
  ],
  ['conflicting DOI', { doi: '10.1234/different' }, 'conflicting-identifiers'],
  [
    'unavailable file',
    { pdf: new Response(null, { status: 404 }) },
    'missing-pdf',
  ],
]) {
  test('hold paper for ' + name, async (t) => {
    sources(t, options)
    const result = await preparePaper('PMC123')
    assert.equal(result.status, 'held')
    assert.equal(result.reason, reason)
    assert.deepEqual(
      result.records.map((record) => record.source),
      ['pmc', 'crossref'],
    )
    if (options.article === null)
      assert.equal(result.records[0].title, 'PMC manifest title')
  })
}

test('keep Crossref metadata when the DOI has no PMC match', async (t) => {
  const reference = '10.1234/study'
  sources(t, { reference, conversionError: 'Identifier not found in PMC' })
  const result = await preparePaper(reference)
  assert.equal(result.reason, 'missing-pdf')
  assert.equal(result.records[0].title, 'A study of memory')
  assert.equal(result.records[0].published, '1998-04-02')
})

test('a temporary download failure does not mark the PDF missing', async (t) => {
  sources(t, { pdf: new Response(null, { status: 503 }) })
  await assert.rejects(preparePaper('PMC123'), { cause: 503 })
})

test('a PMC conversion failure is distinct from an unknown DOI', async (t) => {
  const reference = '10.1234/study'
  sources(t, { reference, conversionError: 'Service unavailable' })
  await assert.rejects(preparePaper(reference), /PMC conversion failed/)
})

test('use the PMC version DOI when the article XML omits it', async (t) => {
  sources(t, {
    article: xml.replace(/<article-id pub-id-type="doi">.*?<\/article-id>/, ''),
    metadata: { doi: '10.1234/Study' },
    conversionDoi: null,
    pdf: new Response(bytes),
  })
  const result = await preparePaper('PMC123')
  assert.equal(result.status, 'ready')
  assert.equal(result.paper.ids.doi, '10.1234/study')
  assert.equal(result.paper.provenance.title.source, 'crossref')
})

test('distinguish an empty PMC bibliography from missing Crossref coverage', async (t) => {
  const response = JSON.parse(work)
  delete response.message.reference
  sources(t, {
    article: xml.replace(/<ref-list>.*?<\/ref-list>/s, '<ref-list/>'),
    crossrefWork: JSON.stringify(response),
    metadata: { pdf_url: undefined },
  })
  const result = await preparePaper('PMC123')
  assert.equal(result.reason, 'missing-pdf')
  const [article, crossref] = result.records
  assert.deepEqual(article.citations, [])
  assert.equal('citations' in crossref, false)
})

test('hold conflicting PMC identifiers before using them for enrichment', async (t) => {
  sources(t, { metadata: { doi: '10.1234/other' } })
  const result = await preparePaper('PMC123')
  assert.equal(result.reason, 'conflicting-identifiers')
  assert.deepEqual(
    result.records.map((record) => record.source),
    ['pmc'],
  )
})
