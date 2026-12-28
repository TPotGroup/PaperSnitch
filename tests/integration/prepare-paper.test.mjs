import assert from 'node:assert/strict'
import test from 'node:test'
import { preparePaper } from '../../apps/worker/src/prepare-paper.ts'
import {
  base,
  bytes,
  object,
  pdfMd5,
  providerFetch,
  work,
  xml,
} from '../fixtures/providers.mjs'

const { Response } = globalThis
function sources(t, options) {
  t.mock.method(globalThis, 'fetch', providerFetch(options))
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

test('keep publisher ORCID identifiers in the order of the chosen byline', async (t) => {
  const licensed = new Response(bytes)
  const crossref = JSON.parse(work)
  crossref.message.author = [
    {
      given: 'Alex',
      family: 'Smith',
      ORCID: 'https://orcid.org/0000-0002-4011-3590',
    },
    {
      given: 'Dana',
      family: 'West',
      ORCID: 'https://example.org/0000-0002-4011-3590',
    },
  ]
  sources(t, { pdf: licensed, crossrefWork: JSON.stringify(crossref) })
  const result = await preparePaper('PMC123')
  assert.equal(result.status, 'ready')
  assert.deepEqual(result.paper.authors, ['Alex Smith', 'Dana West'])
  assert.deepEqual(result.paper.authorOrcids, ['0000-0002-4011-3590', null])
})

const creditLineArticle = xml
  .replace(
    'This article and all third-party material are licensed under CC BY 4.0.',
    'This work uses CC BY 4.0. The images or other third party material in this article are included in the article’s Creative Commons licence, unless indicated otherwise in a credit line to the material.',
  )
  .replace('<abstract><p>', '<abstract><sec><title>Background</title><p>. ')
  .replace('</p></abstract>', '</p></sec></abstract>')

const journalReview = xml
  .replace('research-article', 'review-article')
  .replace(
    'This article and all third-party material are licensed under CC BY 4.0.',
    'This is an open access article under the CC BY license (http://creativecommons.org/licenses/by/4.0/).',
  )

for (const [name, options, expected] of [
  ['published review', {}, 'ready'],
  ['accepted manuscript', { metadata: { is_manuscript: true } }, 'held'],
  ['conflicting manifest', { metadata: { license_code: 'CC BY-NC' } }, 'held'],
  [
    'credit exception',
    {
      article: journalReview.replace(
        '</front>',
        '</front><body><fig><attrib>Source institute</attrib></fig></body>',
      ),
    },
    'held',
  ],
  [
    'noncommercial licence',
    { article: journalReview.replaceAll('licenses/by/', 'licenses/by-nc-nd/') },
    'held',
  ],
  [
    'editorial',
    { article: journalReview.replace('review-article', 'editorial') },
    'held',
  ],
]) {
  test('article-wide grant for ' + name, async (t) => {
    sources(t, { article: journalReview, pdf: new Response(bytes), ...options })
    assert.equal((await preparePaper('PMC123')).status, expected)
  })
}

test('accept article-wide coverage when there is no separate credit restriction', async (t) => {
  sources(t, { article: creditLineArticle, pdf: new Response(bytes) })
  const result = await preparePaper('PMC123')
  assert.equal(result.status, 'ready')
  assert.equal(
    result.paper.abstract,
    'Background: Results from a memory study.',
  )
})

for (const [additionalCredit, expected] of [
  ['', 'ready'],
  [' Panel B © Third party.', 'held'],
  [' The map is excluded from the licence.', 'held'],
]) {
  test(
    'distinguish sample exclusions from rights notices' + additionalCredit,
    async (t) => {
      const article = creditLineArticle.replace(
        '</front>',
        '</front><body><fig><caption>Images that appeared in the experiments are not displayed here due to copyright issues.' +
          additionalCredit +
          '</caption></fig><fn>After excluding 14 participants. Calculated excluding session breaks. Non-exercisers were excluded. Results were similar, except that the following effects were non-significant. Participants who had been excluded from the primary analyses.</fn></body>',
      )
      sources(t, { article, pdf: new Response(bytes) })
      const result = await preparePaper('PMC123')
      assert.equal(result.status, expected)
    },
  )
}

test('take one representation of each formula in a structured PMC abstract', async (t) => {
  function formula(math) {
    return `<inline-formula><alternatives>
      <tex-math>\\documentclass{minimal}\\begin{document}$$duplicate$$\\end{document}</tex-math>
      <mml:math xmlns:mml="http://www.w3.org/1998/Math/MathML"><mml:mrow>${math}</mml:mrow></mml:math>
      <inline-graphic/>
    </alternatives></inline-formula>`
  }
  function statistic(op, value) {
    return formula(
      `<mml:mi>P</mml:mi><mml:mo>${op}</mml:mo><mml:mn>${value}</mml:mn>`,
    )
  }
  const sample = formula(
    '<mml:mi>N</mml:mi><mml:mo>=</mml:mo><mml:mn>2337</mml:mn>',
  )
  const age = formula('<mml:mo>≥</mml:mo>')
  const subscript = formula(
    '<mml:msub><mml:mi>x</mml:mi><mml:mn>2</mml:mn></mml:msub>',
  )
  const texOnly =
    '<inline-formula><tex-math>\\documentclass{minimal}\\begin{document}$$y$$\\end{document}</tex-math></inline-formula>'
  const article = creditLineArticle.replace(
    'Results from a <italic>memory</italic> study.',
    () =>
      `Sample (${sample}, ${age}55 years old). ${statistic('=', '0.020')}, ${statistic('=', '0.003')}, ${statistic('&lt;', '0.001')}. Compare ${subscript} with ${texOnly}.`,
  )
  sources(t, { article, pdf: new Response(bytes) })
  const result = await preparePaper('PMC123')
  assert.equal(
    result.paper.abstract,
    'Background: Sample (N = 2337, ≥55 years old). P = 0.020, P = 0.003, P < 0.001. Compare x₂ with y.',
  )
})

for (const [name, options, reason] of [
  [
    'an exception to article-wide coverage',
    {
      article: creditLineArticle.replace(
        '</front>',
        '</front><body><fig><attrib>© Separate owner. Reproduced with permission.</attrib></fig></body>',
      ),
    },
    'unclear-exclusions',
  ],
  [
    'a restriction inside the licence',
    {
      article: creditLineArticle.replace(
        '</license-p>',
        ' Figure 1 is excluded.</license-p>',
      ),
    },
    'unclear-exclusions',
  ],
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

test('stop a PDF download when its declared size exceeds 64 MiB', async (t) => {
  let stopped = false
  const pdf = new Response(
    new globalThis.ReadableStream({
      cancel() {
        stopped = true
      },
    }),
    { headers: { 'content-length': String(64 * 1024 * 1024 + 1) } },
  )
  sources(t, { pdf })
  await assert.rejects(preparePaper('PMC123'), /import size limit/)
  assert.equal(stopped, true)
})

test('stop metadata over 16 MiB even without a declared size', async (t) => {
  const chunk = new Uint8Array(1024 * 1024)
  let reads = 0
  const stream = new globalThis.ReadableStream({
    pull(controller) {
      if (++reads > 20) controller.close()
      else controller.enqueue(chunk)
    },
  })
  t.mock.method(globalThis, 'fetch', async () => new Response(stream))
  await assert.rejects(preparePaper('PMC123'), /import size limit/)
  assert.ok(reads < 21)
})
