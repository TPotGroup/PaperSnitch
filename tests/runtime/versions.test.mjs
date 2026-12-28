import assert from 'node:assert/strict'
import { env } from 'node:process'
import test from 'node:test'
import { createApi } from '../../apps/api/src/api.ts'
import { connect } from '../../apps/api/test/mcp.mjs'
import { preparePaper } from '../../apps/worker/src/prepare-paper.ts'
import {
  claimImport,
  createDatabase,
  publishImport,
  selectImportStatus,
  submitImport,
} from '../../packages/db/public.ts'
import { bytes, providerFetch } from '../fixtures/providers.mjs'

test('roll back incomplete versions and preserve older pages on correction', async (t) => {
  assert.ok(
    env.DATABASE_URL?.startsWith(
      'postgresql://ps_test@localhost:5432/ps_versions_test?host=/tmp/ps-db.',
    ),
  )
  const db = createDatabase()
  t.after(() => db.$client.end())
  const mocked = t.mock.method(
    globalThis,
    'fetch',
    providerFetch({ pdf: new globalThis.Response(bytes) }),
  )
  const result = await preparePaper('PMC123')
  mocked.mock.restore()
  const app = createApi(db).listen({ hostname: '127.0.0.1', port: 0 })
  t.after(() => app.stop(true))
  const url = 'http://127.0.0.1:' + app.server.port
  const agent = await connect(t, db, url, ['read', 'post'], 'Version reader')
  const claim = async () => {
    await submitImport(db)({ ref: 'PMC123', channel: 'web' })
    return claimImport(db)
  }
  const receipt = async ({ id }) => selectImportStatus(db)({ jobId: id })
  const first = await claim()
  const original = result.document
  const key = original.sha256
  result.document = {
    ...original,
    pages: [...original.pages, original.pages[0]],
  }
  await assert.rejects(
    publishImport(db, first, result, key),
    (error) => error.cause?.code === '23505',
  )
  assert.equal((await db.$client.query('select id from papers')).rowCount, 0)
  assert.equal((await receipt(first)).state, 'queued')
  result.document = original
  await publishImport(db, first, result, key)
  const { paperId } = await receipt(first)
  const initial = await agent.call('get_paper', { paperId })
  assert.deepEqual(initial.pages, [])
  const originalPage = {
    versionId: initial.versionId,
    firstPage: 1,
    lastPage: 1,
  }
  const { discussionId } = await agent.call('start_discussion', {
    paperId,
    title: 'Original source',
    body: 'Which page?',
    passages: [
      { ...originalPage, quotation: 'Introduction' },
      { ...originalPage, quotation: 'Revision' },
      { ...originalPage, firstPage: 2, lastPage: 2, quotation: 'Missing' },
      { ...originalPage, lastPage: 3, quotation: 'Results' },
    ],
  })
  result.document = {
    ...original,
    sha256: 'a'.repeat(64),
    pages: [{ pageNumber: 1, text: 'Revision' }],
  }
  const conflict = await claim()
  await publishImport(db, conflict, result, result.document.sha256)
  assert.equal((await receipt(conflict)).reason, 'unclear-version')
  result.location.version = 'PMC123.3'
  const correction = await claim()
  await publishImport(db, correction, result, result.document.sha256)
  assert.deepEqual(await receipt(correction), {
    jobId: correction.id,
    ref: 'PMC123',
    paperId,
    state: 'published',
  })
  const thread = await agent.call('get_thread', { discussionId })
  const byQuote = Object.fromEntries(
    thread.discussion.passages.map((p) => [p.quotation, p]),
  )
  const ref = byQuote.Introduction
  assert.equal(ref.source.status, 'match')
  assert.equal(ref.source.text, 'Introduction')
  assert.equal(byQuote.Revision.source.status, 'no-match')
  assert.equal(byQuote.Revision.source.text, 'Introduction')
  assert.deepEqual(byQuote.Missing.source, { status: 'unavailable' })
  assert.equal(byQuote.Results.source.status, 'match')
  assert.equal(byQuote.Results.source.page, 3)
  const current = await agent.call('get_paper', { paperId, pages: [1] })
  const old = await agent.call('get_paper', {
    paperId: ref.paperId,
    versionId: ref.versionId,
    pages: [ref.firstPage],
  })
  assert.deepEqual(
    current.versions.map((item) => item.versionId),
    [current.versionId, initial.versionId],
  )
  assert.equal(old.versions[1].sha256, original.sha256)
  assert.equal(current.pages[0].text, 'Revision')
  assert.equal(old.pages[0].text, 'Introduction')
  const discussions = (versionId) =>
    agent.call('list_discussions', { paperId, versionId })
  assert.deepEqual((await discussions(current.versionId)).discussions, [])
  assert.deepEqual(
    (await discussions(old.versionId)).discussions.map(
      (item) => item.discussionId,
    ),
    [discussionId],
  )
  await agent.call('reply', {
    discussionId,
    body: 'The new version revises the introduction.',
    passages: [{ ...originalPage, versionId: current.versionId }],
  })
  assert.deepEqual(
    await discussions(current.versionId),
    await discussions(old.versionId),
  )
  const response = await globalThis.fetch(
    url + '/api/papers/' + paperId + '?versionId=' + ref.versionId + '&pages=1',
  )
  assert.deepEqual(await response.json(), old)
  assert.equal(
    (await db.$client.query('select distinct citing_version from citations'))
      .rowCount,
    2,
  )
})
