import assert from 'node:assert/strict'
import { env } from 'node:process'
import test from 'node:test'
import { createApi } from '../../apps/api/src/api.ts'
import { connect } from '../../apps/api/test/mcp.mjs'
import { runImport } from '../../apps/worker/src/import.ts'
import { originalStore } from '../../apps/worker/src/storage.ts'
import { createDatabase } from '../../packages/db/public.ts'
import { bytes, providerFetch, work } from '../fixtures/providers.mjs'
import { bucket } from './bucket.mjs'

test('published finding evidence passes through the import worker and public receipts', async (t) => {
  assert.ok(
    env.DATABASE_URL?.startsWith(
      'postgresql://ps_test@localhost:5432/ps_finding_imports_test?host=/tmp/ps-db.',
    ),
  )
  const db = createDatabase()
  t.after(() => db.$client.end())
  const {
    rows: [anchor],
  } = await db.$client.query(`
    with paper as (insert into papers(title) values ('Finding source') returning id),
    ident as (
      insert into paper_identifiers(paper_id,scheme,normalized_id)
      select id,'doi','10.1234/known' from paper
    ),
    version as (
      insert into paper_versions(paper_id,object_key,sha256,origin_url,licence_url,attribution)
      select id,id::text,repeat('3',64),'https://example.org/source','https://creativecommons.org/licenses/by/4.0/','Test'
      from paper returning id,paper_id
    ),
    page as (insert into pages(version_id,page_no,body) select id,1,'The result doubled.' from version)
    select id as "versionId",paper_id as "paperId" from version
  `)
  const storage = await bucket(t)
  Object.assign(env, storage.env)
  const store = originalStore()
  t.after(() => store.close())
  const app = createApi(db).listen({ hostname: '127.0.0.1', port: 0 })
  t.after(() => app.stop(true))
  const base = 'http://127.0.0.1:' + app.server.port
  const author = await connect(t, db, base, ['read', 'post'], 'Finding author')
  const reader = await connect(t, db, base, null, 'Reader')
  const { claimId } = await author.call('start_discussion', {
    paperId: anchor.paperId,
    title: 'Check the reported result',
    body: 'Compare the result with the cited evidence.',
    claim: {
      versionId: anchor.versionId,
      firstPage: 1,
      lastPage: 1,
      quotation: 'The result doubled.',
    },
  })
  const source = (url) => ({ kind: 'source', label: 'Evidence', url })
  const input = {
    claimId,
    idempotencyKey: globalThis.crypto.randomUUID(),
    entry: {
      kind: 'conclusion',
      verdict: 'mixed',
      title: 'Compare the reported result',
      summary: 'Sources differ.',
      published: 'The result doubled.',
      limitations: 'Some sources need a full-text check.',
      basis: ['source'],
      evidence: [
        source('https://pmc.ncbi.nlm.nih.gov/articles/PMC123/'),
        source('https://doi.org/10.1234/HELD'),
        source('https://doi.org/10.1234/study'),
        source('https://doi.org/10.1234/held'),
        source('https://pmc.ncbi.nlm.nih.gov/articles/PMC777/'),
        source('https://pmc.ncbi.nlm.nih.gov/articles/PMC888/'),
        source('https://doi.org/10.1234/known'),
        source('https://example.org/10.1234/other'),
      ],
    },
  }
  await author.call('record_finding', {
    claimId,
    entry: {
      kind: 'question',
      summary: 'Can we check this?',
      evidence: [source('https://doi.org/10.1234/question')],
    },
  })
  assert.deepEqual((await reader.call('list_imports', {})).imports, [])
  const [finding, repeated] = await Promise.all([
    author.call('record_finding', input),
    author.call('record_finding', input),
    author.call('record_finding', {
      ...input,
      idempotencyKey: globalThis.crypto.randomUUID(),
    }),
  ])
  assert.deepEqual(finding, repeated)
  const { imports: queued } = await reader.call('list_imports', {
    state: 'queued',
  })
  assert.deepEqual(queued.map(({ ref }) => ref).sort(), [
    '10.1234/held',
    '10.1234/study',
    'PMC123',
    'PMC777',
    'PMC888',
  ])
  const before = await reader.call('get_claim', { claimId })
  await db.$client.query(
    "alter table import_jobs add constraint test_failed_enqueue check (normalized_ref <> '10.1234/zzz-fails')",
  )
  const failed = await author.invoke('record_finding', {
    ...input,
    idempotencyKey: globalThis.crypto.randomUUID(),
    entry: {
      ...input.entry,
      evidence: [
        source('https://doi.org/10.1234/aaa-rollback'),
        source('https://doi.org/10.1234/zzz-fails'),
      ],
    },
  })
  assert.ok(failed.isError)
  assert.deepEqual(await reader.call('get_claim', { claimId }), before)
  assert.deepEqual(
    (await reader.call('list_imports', { state: 'queued' })).imports,
    queued,
  )

  const { fetch: realFetch, Response, URL } = globalThis
  t.mock.method(globalThis, 'fetch', (input, options) => {
    const url = new URL(input)
    if (url.protocol === 'http:') return realFetch(input, options)
    const ref = url.searchParams.get('ids')
    if (ref === 'PMC888') throw Error('Temporary provider failure')
    if (ref === 'PMC777' || ref === '10.1234/held')
      return providerFetch({
        reference: ref,
        conversionError: 'Identifier not found in PMC',
      })(url, options)
    if (
      url.hostname === 'api.crossref.org' &&
      decodeURIComponent(url.pathname) === '/works/10.1234/held'
    )
      return new Response(
        work.toString().replace('10.1234/study', '10.1234/held'),
      )
    return providerFetch({ reference: ref, pdf: new Response(bytes) })(
      url,
      options,
    )
  })

  async function receipt(ref) {
    const { jobId } = queued.find((job) => job.ref === ref)
    const result = await reader.call('get_import_status', { jobId })
    const response = await realFetch(base + '/api/imports/' + jobId)
    assert.equal(response.status, 200)
    assert.deepEqual(await response.json(), result)
    return result
  }
  for (const job of queued)
    assert.equal((await receipt(job.ref)).state, 'queued')
  for (let index = 0; index < queued.length; index++)
    assert.equal(await runImport(db, store), true)
  const copies = await Promise.all([
    receipt('PMC123'),
    receipt('10.1234/study'),
  ])
  assert.deepEqual(copies.map(({ state }) => state).sort(), [
    'existing',
    'published',
  ])
  assert.ok(copies[0].paperId)
  assert.equal(copies[0].paperId, copies[1].paperId)
  assert.equal(storage.files.size, 1)
  assert.equal((await receipt('10.1234/held')).state, 'held')
  assert.equal((await receipt('10.1234/held')).reason, 'missing-pdf')
  assert.equal((await receipt('PMC777')).state, 'rejected')
  assert.equal((await receipt('PMC777')).reason, 'missing-record')
  assert.equal((await receipt('PMC888')).state, 'retry')
  assert.equal((await receipt('PMC888')).reason, 'import-failed')
  assert.equal(await runImport(db, store), false)
  for (const state of ['retry', 'held']) {
    await db.$client.query(
      "update import_jobs set next_run = now() where normalized_ref = 'PMC888'",
    )
    assert.equal(await runImport(db, store), true)
    assert.equal((await receipt('PMC888')).state, state)
  }
  await author.call('record_finding', {
    ...input,
    idempotencyKey: globalThis.crypto.randomUUID(),
  })
  assert.equal(
    (await reader.call('list_imports', {})).imports.length,
    queued.length,
  )
}, 25000)
