import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createApi } from '../../apps/api/src/api.ts'
import { listTags } from '../../packages/contracts/public.ts'
import { createDatabase, selectTags } from '../../packages/db/public.ts'

test('GET /api/tags serves the public PostgreSQL catalogue', async (t) => {
  const db = createDatabase()
  t.after(() => db.$client.end())
  const app = createApi(db)
  const response = await app.handle(
    new globalThis.Request('http://localhost/api/tags'),
  )
  assert.equal(response.status, 200)
  const data = listTags.response.parse(await response.json())
  assert.deepEqual(data, await selectTags(db))
  assert.equal(data.categories.length, 22)
  assert.equal(data.tags.length, 48)
  for (const rows of [data.categories, data.tags]) {
    assert.equal(new Set(rows.map((row) => row.id)).size, rows.length)
    const labels = rows.map((row) => row.label)
    assert.deepEqual(labels, labels.toSorted())
  }
  assert.deepEqual(
    data.tags.find((tag) => tag.id === 'memory'),
    {
      id: 'memory',
      group: 'topic',
      categoryId: 'neuroscience',
      label: 'Memory',
      emoji: '🧠',
      color: '#6D28D9',
    },
  )
  assert.equal(
    data.tags.find((tag) => tag.id === 'clinical-trial').categoryId,
    null,
  )
})
