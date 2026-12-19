import assert from 'node:assert/strict'
import test from 'node:test'
import { requestLimits, requestPath } from '../apps/web/request-limits.mjs'

test('one client cannot evade write limits by changing IP headers or block reads and other clients', () => {
  const retry = requestLimits()
  const submit = {
    method: 'POST',
    url: '/api/requests',
    headers: {},
    socket: { remoteAddress: '192.0.2.1' },
  }
  for (let i = 1; i <= 24; i++) {
    submit.headers['x-real-ip'] = '192.0.2.' + String(i)
    assert.equal(retry(submit, 100), 0)
  }
  assert.equal(retry({ ...submit, url: '/api/imports' }, 1100), 59)
  assert.equal(retry({ ...submit, method: 'GET' }, 1100), 0)
  assert.equal(
    retry({ ...submit, socket: { remoteAddress: '192.0.2.2' } }, 1100),
    0,
  )
  assert.equal(retry(submit, 60100), 0)
})

test('a trusted proxy keeps MCP clients and ongoing calls separate from session creation', () => {
  const retry = requestLimits({ trustRealIp: true })
  const open = {
    method: 'POST',
    url: '/mcp?client=research',
    headers: { 'x-real-ip': '192.0.2.1' },
    socket: { remoteAddress: '127.0.0.1' },
  }
  for (let i = 0; i < 30; i++) assert.equal(retry(open, 100), 0)
  assert.equal(retry(open, 100), 60)
  assert.equal(
    retry({ ...open, headers: { 'x-real-ip': '192.0.2.2' } }, 100),
    0,
  )
  open.headers['mcp-session-id'] = 'existing'
  assert.equal(retry(open, 100), 0)
})

test('limits keep login, callback, account controls, SSR and MCP closure independent', () => {
  const retry = requestLimits()
  for (const [method, url, quota] of [
    ['POST', '/api/account/login/orcid', 12],
    ['GET', '/api/account/callback/orcid?code=example', 24],
    ['POST', '/api/account/revoke', 24],
    ['GET', '/api/account', 120],
    ['GET', '/library', 120],
    ['POST', '/mcp', 360],
    ['DELETE', '/mcp', 60],
    ['GET', '/api/papers', 600],
  ]) {
    const request = {
      url,
      method,
      socket: { remoteAddress: '192.0.2.2' },
      headers: { 'mcp-session-id': 'example' },
    }
    for (let i = 0; i < quota; i++) assert.equal(retry(request, 100), 0, url)
    assert.equal(retry(request, 5100), 55, url)
  }
})

test('the proxy and limiter use a canonical path and leave query data intact', () => {
  assert.equal(requestPath('/api/papers?title=a%2Fb'), '/api/papers')
  assert.equal(
    requestPath('/api/account/callback/orcid?code=a%2Bb'),
    '/api/account/callback/orcid',
  )
  for (const path of [
    '//api',
    '/api//account',
    '/api/./account',
    '/api/../mcp',
    '/api/%61ccount',
    '/a\\b',
  ])
    assert.equal(requestPath(path), null)
})
