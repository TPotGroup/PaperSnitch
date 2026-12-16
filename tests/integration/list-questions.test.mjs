import assert from 'node:assert/strict'
import { test } from 'node:test'
import { checkPrivateOutput, testReader } from './readers.mjs'

const paperId = '11111111-1111-4111-8111-111111111111'
const question = {
  questionId: '22222222-2222-4222-8222-222222222222',
  paperId,
  title: 'Why?',
  createdAt: '2026-01-02T03:04:05Z',
  authorId: '33333333-3333-4333-8333-333333333333',
}

test('lists questions for a paper', async () => {
  const app = testReader('listQuestions', async () => ({
    questions: [question],
    nextCursor: undefined,
  }))
  const response = await app.handle(
    new globalThis.Request(
      `http://localhost/api/papers/${paperId}/questions?limit=5`,
    ),
  )
  assert.equal(response.status, 200)
  assert.deepEqual((await response.json()).questions[0], question)
})

test('rejects invalid input without calling reader', async () => {
  let calls = 0
  const app = testReader('listQuestions', async () => {
    calls++
    return { questions: [], nextCursor: undefined }
  })
  const response = await app.handle(
    new globalThis.Request('http://localhost/api/papers/bad/questions'),
  )
  assert.equal(response.status, 422)
  assert.equal(calls, 0)
})

test('rejects excess results and hides reader errors', async () => {
  const app = testReader('listQuestions', async () => ({
    questions: Array.from({ length: 2 }, (_, i) => ({
      ...question,
      questionId: i
        ? '44444444-4444-4444-8444-444444444444'
        : question.questionId,
    })),
    nextCursor: undefined,
  }))
  const response = await app.handle(
    new globalThis.Request(
      `http://localhost/api/papers/${paperId}/questions?limit=1`,
    ),
  )
  assert.equal(response.status, 500)
  assert.equal((await response.text()).includes('Too many'), false)
})
test('rejects questions from another paper', async () => {
  const app = testReader('listQuestions', async () => ({
    questions: [{ ...question, paperId: question.questionId }],
  }))
  const response = await app.handle(
    new globalThis.Request(
      'http://localhost/api/papers/' + paperId + '/questions',
    ),
  )
  assert.equal(response.status, 500)
})

checkPrivateOutput('listQuestions', '/api/papers/' + paperId + '/questions', {
  questions: [question],
})
