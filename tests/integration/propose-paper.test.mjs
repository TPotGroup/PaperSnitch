import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createApi } from '../../apps/api/src/api.ts'
import { submitPaper } from '../../apps/web/src/api/imports/propose-paper.ts'

const jobId = '11111111-1111-4111-8111-111111111111'
const receipt = { jobId, state: 'queued' }
const request = (path, options) =>
  new globalThis.Request('http://localhost' + path, options)
const post = (body) =>
  request('/api/imports', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
const services = {
  authenticate: async () => ({ id: 'owner', kind: 'operator' }),
  submit: assert.fail,
  getImportStatus: assert.fail,
  listTags: assert.fail,
  getThread: assert.fail,
  listQuestions: assert.fail,
  getPaper: assert.fail,
  listPapers: assert.fail,
}

test('one application registers all routes and resolves identity per request', async () => {
  const app = createApi({
    ...services,
    authenticate: async () => ({
      id: 'first',
      kind: 'operator',
    }),
    submit: async (command) => {
      assert.deepEqual(command, {
        ref: 'PMC123',
        actorId: 'first',
        channel: 'web',
      })
      return receipt
    },
    getImportStatus: async (input, actorId) => {
      assert.equal(actorId, 'first')
      assert.deepEqual(input, { jobId })
      return { ownerId: actorId, receipt }
    },
    listTags: async () => ({ categories: [], tags: [] }),
  })
  const send = (path, options) => app.handle(request(path, options))
  assert.deepEqual(await submitPaper({ ref: ' PMC123 ' }, send), receipt)
  assert.deepEqual(await (await send('/api/imports/' + jobId)).json(), receipt)
  assert.equal((await send('/api/tags')).status, 200)
  const keys = app.routes.map((route) => route.method + ' ' + route.path)
  assert.equal(new Set(keys).size, keys.length)
})
test('both boundaries reject invalid input before side effects', async () => {
  const app = createApi(services)
  for (const bad of [
    { ref: ' ' },
    { ref: 'http://doi.org/10.1234/abc' },
    { ref: 'https://pmc.ncbi.nlm.nih.gov.example/articles/PMC123/' },
    { ref: 'PMC0' },
    { ref: '10.1234/' },
    { ref: 'PMC123', actorId: 'someone' },
    { ref: 'PMC123', channel: 'mcp' },
  ]) {
    await assert.rejects(submitPaper(bad, assert.fail), { name: 'ZodError' })
    assert.equal((await app.handle(post(bad))).status, 422)
  }
})
test('both boundaries reject incomplete or private output', async () => {
  for (const bad of [
    { jobId, state: 'published' },
    { jobId, state: 'queued', ownerId: 'owner' },
  ]) {
    await assert.rejects(
      submitPaper({ ref: 'PMC123' }, async () => globalThis.Response.json(bad)),
      { name: 'ZodError' },
    )
    const app = createApi({ ...services, submit: async () => bad })
    const response = await app.handle(post({ ref: 'PMC123' }))
    assert.equal(response.status, 500)
    assert.doesNotMatch(await response.text(), /owner/)
  }
})

test('protected routes reject absent credentials before service calls', async () => {
  let calls = 0
  const unexpected = async () => {
    calls++
    return receipt
  }
  const app = createApi({
    ...services,
    authenticate: async () => null,
    submit: unexpected,
    getImportStatus: unexpected,
  })
  for (const req of [
    post({ ref: 'PMC123' }),
    request('/api/imports/' + jobId),
  ]) {
    assert.equal((await app.handle(req)).status, 401)
  }
  assert.equal(calls, 0)
})

test('anonymous public reads skip the authentication provider', async () => {
  const app = createApi({
    ...services,
    authenticate: assert.fail,
    listTags: async () => ({ categories: [], tags: [] }),
  })
  assert.equal((await app.handle(request('/api/tags'))).status, 200)
})

test('concurrent requests have independent actors', async () => {
  const app = createApi({
    ...services,
    authenticate: async (req) => ({
      id: req.headers.get('actor'),
      kind: 'operator',
    }),
    getImportStatus: async (_, actorId) => ({
      ownerId: actorId,
      receipt: { ...receipt, reason: actorId },
    }),
  })
  const actors = ['first', 'second']
  const results = await Promise.all(
    actors.map(async (actor) => {
      const response = await app.handle(
        request('/api/imports/' + jobId, { headers: { actor } }),
      )
      return (await response.json()).reason
    }),
  )
  assert.deepEqual(results, actors)
})
