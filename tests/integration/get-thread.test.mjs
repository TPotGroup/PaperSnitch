import assert from 'node:assert/strict'
import { test } from 'node:test'
import { checkPrivateOutput, testReader } from './readers.mjs'

const qid = '11111111-1111-4111-8111-111111111111'
const aid = '22222222-2222-4222-8222-222222222222'
const pid = '33333333-3333-4333-8333-333333333333'
const data = {
  question: {
    questionId: qid,
    paperId: pid,
    authorId: aid,
    title: 'Why?',
    body: 'Explain',
    passages: [],
  },
  replies: [
    {
      replyId: '44444444-4444-4444-8444-444444444444',
      questionId: qid,
      authorId: aid,
      body: 'Answer',
      passages: [],
    },
  ],
}

test('gets thread', async () => {
  const app = testReader('getThread', async () => data)
  const response = await app.handle(
    new globalThis.Request(`http://localhost/api/questions/${qid}`),
  )
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), data)
})
test('rejects invalid input without reader call', async () => {
  let calls = 0
  const app = testReader('getThread', async () => {
    calls++
    return data
  })
  const response = await app.handle(
    new globalThis.Request('http://localhost/api/questions/nope'),
  )
  assert.equal(response.status, 422)
  assert.equal(calls, 0)
})
test('rejects wrong thread identity', async () => {
  const app = testReader('getThread', async () => ({
    ...data,
    question: { ...data.question, questionId: aid },
  }))
  const response = await app.handle(
    new globalThis.Request(`http://localhost/api/questions/${qid}`),
  )
  assert.equal(response.status, 500)
})
test('a message can cite several passages but cannot reverse a range', async () => {
  const passage = { versionId: pid, firstPage: 1, lastPage: 2 }
  const url = 'http://localhost/api/questions/' + qid
  for (const [firstPage, status] of [
    [2, 200],
    [3, 500],
  ]) {
    const app = testReader('getThread', async () => ({
      ...data,
      question: {
        ...data.question,
        passages: [passage, { ...passage, firstPage }],
      },
    }))
    assert.equal((await app.handle(new globalThis.Request(url))).status, status)
  }
})

checkPrivateOutput('getThread', '/api/questions/' + qid, data)

test('missing question returns 404', async () => {
  const app = testReader('getThread', async () => null)
  assert.equal(
    (
      await app.handle(
        new globalThis.Request('http://localhost/api/questions/' + qid),
      )
    ).status,
    404,
  )
})
