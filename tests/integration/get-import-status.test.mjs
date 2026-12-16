import assert from 'node:assert/strict'
import { test } from 'node:test'
import { testReader } from './readers.mjs'

const jobId = '11111111-1111-4111-8111-111111111111'
const url = `http://localhost/api/imports/${jobId}`
function statusApp(read) {
  return testReader('getImportStatus', async (input) => {
    const receipt = await read(input)
    return receipt && { ownerId: 'owner', receipt }
  })
}
test('returns import status', async () => {
  const app = statusApp(async (input) => ({
    ...input,
    state: 'queued',
  }))
  const response = await app.handle(new globalThis.Request(url))
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), { jobId, state: 'queued' })
})
test('rejects invalid ID without calling reader', async () => {
  let calls = 0
  const app = statusApp(async () => {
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
  const app = statusApp(async () => ({
    jobId: '22222222-2222-4222-8222-222222222222',
    state: 'queued',
  }))
  assert.equal((await app.handle(new globalThis.Request(url))).status, 500)
})

test('rejects private fields in the public receipt', async () => {
  const app = statusApp(async () => ({
    jobId,
    state: 'queued',
    ownerId: 'private-value',
  }))
  const response = await app.handle(new globalThis.Request(url))
  assert.equal(response.status, 500)
  assert.doesNotMatch(await response.text(), /private-value/)
})

test('a different owner and a missing receipt are indistinguishable', async () => {
  const responses = []
  for (const result of [
    null,
    { ownerId: 'other', receipt: { jobId, state: 'held', reason: 'private' } },
  ]) {
    const app = testReader('getImportStatus', async () => result)
    const response = await app.handle(new globalThis.Request(url))
    assert.equal(response.status, 404)
    responses.push(await response.text())
  }
  assert.equal(responses[0], responses[1])
})

test('status accepts a complete receipt and rejects unknown filters', async () => {
  const receipt = {
    jobId,
    state: 'published',
    paperId: '22222222-2222-4222-8222-222222222222',
  }
  const app = statusApp(async () => receipt)
  assert.deepEqual(
    await (await app.handle(new globalThis.Request(url))).json(),
    receipt,
  )
  assert.equal(
    (await app.handle(new globalThis.Request(url + '?actorId=other'))).status,
    422,
  )
})
