import assert from 'node:assert/strict'
import test from 'node:test'
import { validatedWebOrigin } from '../../apps/api/src/web-origin.ts'

test('hosted API requires a fixed HTTPS origin before startup', () => {
  for (const origin of [
    undefined,
    '',
    'http://papers.example',
    'https://papers.example/research',
    'https://user@papers.example',
    'https://papers.example?query=1',
    'https://papers.example#path',
    'invalid',
  ])
    assert.throws(() => validatedWebOrigin(origin, true), /WEB_ORIGIN/)
  assert.equal(
    validatedWebOrigin('https://papers.example:8443/', true),
    'https://papers.example:8443',
  )
})

test('a local API can use a loopback HTTP origin or omit it', () => {
  assert.equal(validatedWebOrigin(undefined, false), undefined)
  for (const host of ['127.0.0.1', 'localhost', '[::1]']) {
    const origin = 'http://' + host + ':3100'
    assert.equal(validatedWebOrigin(origin, false), origin)
    assert.throws(() => validatedWebOrigin(origin, true), /WEB_ORIGIN/)
  }
  assert.throws(
    () => validatedWebOrigin('http://papers.example', false),
    /WEB_ORIGIN/,
  )
})
