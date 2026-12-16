import assert from 'node:assert/strict'
import { test } from 'node:test'
import { checkPrivateOutput, testReader } from './readers.mjs'

test('lists papers and validates query and response', async () => {
  const paperId = '11111111-1111-4111-8111-111111111111'
  let calls = 0
  const app = testReader('listPapers', async (query) => {
    assert.deepEqual(query, {
      title: 'Paper',
      limit: 2,
      tagIds: ['memory', 'trial'],
    })
    calls += 1
    return {
      papers: [
        { paperId, title: 'Paper A', authors: ['Ada'], year: 2020, tagIds: [] },
      ],
      nextCursor: undefined,
    }
  })
  const response = await app.handle(
    new globalThis.Request(
      'http://localhost/api/papers?title=Paper&limit=2&tagIds=memory,trial',
    ),
  )
  assert.equal(response.status, 200)
  assert.equal((await response.json()).papers[0].paperId, paperId)
  const invalid = await app.handle(
    new globalThis.Request('http://localhost/api/papers?limit=0'),
  )
  assert.equal(invalid.status, 422)
  assert.equal(calls, 1)
})
test('rejects empty filter IDs and excess results', async () => {
  const paper = {
    paperId: '11111111-1111-4111-8111-111111111111',
    title: 'Paper',
    authors: [],
    year: null,
    tagIds: [],
  }
  const app = testReader('listPapers', async () => ({
    papers: [paper, paper],
  }))
  for (const [query, status] of [
    ['tagIds=memory,', 422],
    ['limit=1', 500],
  ]) {
    const response = await app.handle(
      new globalThis.Request('http://localhost/api/papers?' + query),
    )
    assert.equal(response.status, status)
  }
})

checkPrivateOutput('listPapers', '/api/papers', { papers: [] })
