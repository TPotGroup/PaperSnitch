import assert from 'node:assert/strict'
import { test } from 'node:test'
import { checkPrivateOutput, testReader } from './readers.mjs'

test('lists tags and categories', async () => {
  let calls = 0
  const app = testReader('listTags', async () => {
    calls++
    return {
      categories: [
        { id: 'c', label: 'Science', emoji: '🔬', color: '#123456' },
      ],
      tags: [
        {
          id: 't',
          label: 'Study',
          emoji: '📚',
          color: '#abcdef',
          group: 'topic',
          categoryId: 'c',
        },
      ],
    }
  })
  const response = await app.handle(
    new globalThis.Request('http://localhost/api/tags'),
  )
  assert.equal(response.status, 200)
  assert.equal((await response.json()).tags.length, 1)
  assert.equal(calls, 1)
})
test('rejects invalid query without reader call', async () => {
  let calls = 0
  const app = testReader('listTags', async () => {
    calls++
    return { categories: [], tags: [] }
  })
  const response = await app.handle(
    new globalThis.Request('http://localhost/api/tags?unexpected=x'),
  )
  assert.equal(response.status, 422)
  assert.equal(calls, 0)
})

test('rejects invalid tag categories and private results', async () => {
  const tag = {
    id: 'memory',
    group: 'topic',
    categoryId: null,
    label: 'Memory',
    emoji: '🧠',
    color: '#abcdef',
  }
  for (const item of [
    tag,
    { ...tag, categoryId: 'missing' },
    { ...tag, group: 'design', categoryId: 'health' },
  ]) {
    const app = testReader('listTags', async () => ({
      categories: [],
      tags: [item],
    }))
    const response = await app.handle(
      new globalThis.Request('http://localhost/api/tags'),
    )
    assert.equal(response.status, 500)
    assert.doesNotMatch(await response.text(), /secret/)
  }
})

checkPrivateOutput('listTags', '/api/tags', { categories: [], tags: [] })
