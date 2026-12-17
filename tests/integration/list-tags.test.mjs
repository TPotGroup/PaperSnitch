import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createApi } from '../../apps/api/src/api.ts'
import { listTags } from '../../packages/contracts/public.ts'
import { createDatabase } from '../../packages/db/public.ts'

test('the public API only registers the tags route', async () => {
  const db = createDatabase({ DATABASE_URL: 'postgresql://localhost/test' })
  const app = createApi(db)
  await db.$client.end()
  assert.deepEqual(
    app.routes.map(({ method, path }) => [method, path]),
    [['GET', listTags.path]],
  )
  const get = (path) =>
    app.handle(new globalThis.Request('http://localhost' + path))
  assert.equal((await get('/api/papers')).status, 404)
  assert.equal((await get('/api/tags?unexpected=x')).status, 422)
  const response = await get('/api/tags')
  assert.equal(response.status, 500)
  assert.equal(await response.text(), 'Internal error')
})

test('rejects invalid tag categories and private results', () => {
  const tag = {
    id: 'memory',
    group: 'topic',
    categoryId: null,
    label: 'Memory',
    emoji: '🧠',
    color: '#abcdef',
  }
  for (const result of [
    { categories: [], tags: [tag] },
    { categories: [], tags: [{ ...tag, categoryId: 'missing' }] },
    {
      categories: [],
      tags: [{ ...tag, group: 'design', categoryId: 'health' }],
    },
    { categories: [], tags: [], ownerId: 'private-value' },
  ]) {
    assert.equal(listTags.response.safeParse(result).success, false)
  }
})
