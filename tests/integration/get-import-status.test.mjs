import assert from 'node:assert/strict'
import { test } from 'node:test'
import { checkPrivateOutput, testReader } from './readers.mjs'

const jobId = '11111111-1111-4111-8111-111111111111'
const url = `http://localhost/api/imports/${jobId}`
test('returns import status', async () => {
  const app = testReader('getImportStatus', async (input) => ({
    ...input,
    state: 'queued',
  }))
  const response = await app.handle(new globalThis.Request(url))
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), { jobId, state: 'queued' })
})
test('rejects invalid ID without calling reader', async () => {
  let calls = 0
  const app = testReader('getImportStatus', async () => {
    calls++
    return { jobId, state: 'queued' }
  })
  assert.equal(
    (
      await app.handle(
        new globalThis.Request('http://localhost/api/imports/nope'),
      )
    ).status,
    422,
  )
  assert.equal(calls, 0)
})
test('rejects mismatched job identity', async () => {
  const app = testReader('getImportStatus', async () => ({
    jobId: '22222222-2222-4222-8222-222222222222',
    state: 'queued',
  }))
  assert.equal((await app.handle(new globalThis.Request(url))).status, 500)
})

checkPrivateOutput('getImportStatus', '/api/imports/' + jobId, {
  jobId,
  state: 'queued',
})

test('missing or inaccessible receipt returns 404', async () => {
  const app = testReader('getImportStatus', async () => null)
  assert.equal((await app.handle(new globalThis.Request(url))).status, 404)
})

test('status accepts a complete receipt and rejects unknown filters', async () => {
  const receipt = {
    jobId,
    state: 'published',
    paperId: '22222222-2222-4222-8222-222222222222',
  }
  const app = testReader('getImportStatus', async () => receipt)
  assert.deepEqual(
    await (await app.handle(new globalThis.Request(url))).json(),
    receipt,
  )
  assert.equal(
    (await app.handle(new globalThis.Request(url + '?actorId=other'))).status,
    422,
  )
})
