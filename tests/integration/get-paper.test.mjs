import assert from 'node:assert/strict'
import { test } from 'node:test'
import { checkPrivateOutput, testReader } from './readers.mjs'

const id = '11111111-1111-4111-8111-111111111111'
const result = {
  paperId: id,
  title: 'Paper',
  versionId: id,
  pdfUrl: 'https://example.org/p.pdf',
  pages: [],
}
test('get paper returns strict metadata', async () => {
  const app = testReader('getPaper', async (input) => {
    assert.equal(input.paperId, id)
    return result
  })
  const response = await app.handle(
    new globalThis.Request(`http://localhost/api/papers/${id}`),
  )
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), result)
})
test('invalid id does not call reader', async () => {
  const app = testReader('getPaper', async () => assert.fail('reader called'))
  assert.equal(
    (await app.handle(new globalThis.Request('http://localhost/api/papers/no')))
      .status,
    422,
  )
})
test('reject mismatched paper identity', async () => {
  const app = testReader('getPaper', async () => ({
    ...result,
    paperId: '22222222-2222-4222-8222-222222222222',
  }))
  assert.equal(
    (
      await app.handle(
        new globalThis.Request(`http://localhost/api/papers/${id}`),
      )
    ).status,
    500,
  )
})

test('validates version and pages before exposing text', async () => {
  const url = 'http://localhost/api/papers/' + id
  const app = testReader('getPaper', async () => ({
    ...result,
    pages: [{ page: 2, text: 'private' }],
  }))
  for (const [query, status] of [
    ['', 500],
    ['?pages=2,3', 200],
    ['?pages=0', 422],
    ['?pages=99999999999', 422],
    ['?pages=2&versionId=22222222-2222-4222-8222-222222222222', 500],
  ]) {
    const response = await app.handle(new globalThis.Request(url + query))
    assert.equal(response.status, status)
    if (status !== 200) assert.doesNotMatch(await response.text(), /private/)
  }
})

checkPrivateOutput('getPaper', '/api/papers/' + id, result)

test('missing paper or version returns 404', async () => {
  const app = testReader('getPaper', async () => null)
  for (const suffix of ['', '?versionId=' + id]) {
    assert.equal(
      (
        await app.handle(
          new globalThis.Request('http://localhost/api/papers/' + id + suffix),
        )
      ).status,
      404,
    )
  }
})
