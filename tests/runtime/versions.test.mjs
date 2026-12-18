import assert from 'node:assert/strict'
import { env } from 'node:process'
import test from 'node:test'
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
  t.mock.method(
    globalThis,
    'fetch',
    providerFetch({ pdf: new globalThis.Response(bytes) }),
  )
  const result = await preparePaper('PMC123')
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
  assert.ok(paperId)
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
    paperId,
    state: 'published',
  })
  const { rows } = await db.$client.query(
    'select body from pages join paper_versions on version_id=id where page_no=1 order by body',
  )
  assert.deepEqual(rows, [{ body: 'Introduction' }, { body: 'Revision' }])
  assert.equal(
    (await db.$client.query('select distinct citing_version from citations'))
      .rowCount,
    2,
  )
})
