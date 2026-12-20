import assert from 'node:assert/strict'
import { env } from 'node:process'
import test from 'node:test'
import { createApi } from '../../apps/api/src/api.ts'
import { providers } from '../../apps/api/test/sign-in.mjs'
import { credentialDigest } from '../../packages/core/public.ts'
import {
  createDatabase,
  issueCredential,
  selectAgent,
} from '../../packages/db/public.ts'

test('sign-in binds the browser, provider and operator. Only owners can revoke access.', async (t) => {
  assert.ok(env.DATABASE_URL?.includes('/ps_accounts_test?host=/tmp/ps-db.'))
  const origin = 'https://research.example.org'
  const pending = await providers(t, origin)
  const db = createDatabase()
  t.after(() => db.$client.end())
  const app = createApi(db)
  const request = (path, cookie = '', body, from = origin) =>
    app.handle(
      new globalThis.Request(origin + '/api/account' + path, {
        method: body ? 'POST' : 'GET',
        headers: {
          cookie,
          origin: from,
          ...(body ? { 'content-type': 'application/json' } : {}),
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
      }),
    )
  const read = async (cookie) => {
    const result = await request('', cookie)
    assert.equal(result.status, 200)
    assert.equal(result.headers.get('cache-control'), 'no-store')
    return (await result.json()).account
  }
  const start = async (provider, code) => {
    const r = await request('/login/' + provider, '', {})
    assert.equal(r.status, 303)
    const consent = new globalThis.URL(r.headers.get('location'))
    const p = consent.searchParams
    const path = '/callback/' + provider
    assert.equal(p.get('redirect_uri'), origin + '/api/account' + path)
    assert.ok(!p.has('client_secret'))
    assert.ok(!p.get('scope')?.includes('email'))
    pending.set(code, p)
    return {
      path: path + '?code=' + code + '&state=' + p.get('state'),
      cookie: r.headers.get('set-cookie').split(';')[0],
    }
  }
  const finish = async ({ path, cookie }) => {
    const r = await request(path, cookie)
    assert.equal(r.status, 303)
    assert.equal(r.headers.get('location'), origin + '/agents#account')
    const value = r.headers
      .getSetCookie()
      .find((item) => item.startsWith('__Host-ps-session='))
    assert.match(value, /Secure; HttpOnly; SameSite=Lax/)
    return value.split(';')[0]
  }
  const fails = async (path, cookie) =>
    assert.match(
      (await request(path, cookie)).headers.get('location'),
      /signin=failed/,
    )
  assert.equal(await read(), null)
  assert.equal(
    (await request('/login/orcid', '', {}, 'https://other.invalid')).status,
    403,
  )
  const attempt = await start('orcid', 'ok')
  await fails(attempt.path, '')
  await fails(attempt.path.replace('orcid', 'google'), attempt.cookie)
  const cookie = await finish(attempt)
  await fails(attempt.path, attempt.cookie)
  const bad = await start('google', 'bad')
  await fails(bad.path, bad.cookie)
  const owner = await read(cookie)
  assert.equal(owner.provider, 'orcid')
  const issue = (operatorId) =>
    issueCredential(db, {
      identity: { displayName: 'Analyst', operatorId },
      scopes: ['read', 'post'],
      expiresAt: new Date(Date.now() + 3600000),
    })
  const key = await issue(owner.operatorId)
  const github = await finish(await start('github', 'second'))
  const other = await read(github)
  assert.notEqual(other.operatorId, owner.operatorId)
  await issue(other.operatorId)
  const google = await read(await finish(await start('google', 'third')))
  assert.equal(google.agents.length, 0)
  assert.notEqual(google.operatorId, owner.operatorId)
  const own = await read(cookie)
  assert.equal(own.agents.length, 1)
  assert.deepEqual(own.agents[0].grants[0].scopes, ['read', 'post'])
  assert.ok(!JSON.stringify(own).includes(key.token))
  const input = { agentId: key.agentId }
  assert.equal(
    (await request('/revoke', cookie, input, 'https://other.invalid')).status,
    403,
  )
  assert.equal((await request('/revoke', github, input)).status, 404)
  assert.equal((await request('/revoke', '', input)).status, 404)
  assert.ok(await selectAgent(db, credentialDigest(key.token)))
  assert.deepEqual(await (await request('/revoke', cookie, input)).json(), {
    revoked: 1,
  })
  assert.equal(await selectAgent(db, credentialDigest(key.token)), undefined)
  assert.deepEqual((await read(cookie)).agents[0].grants, [])
  assert.equal((await request('/logout', cookie, {})).status, 200)
  assert.equal(await read(cookie), null)
  const next = await finish(await start('orcid', 'return'))
  assert.equal((await read(next)).operatorId, owner.operatorId)
  await db.$client.query(
    "update operator_sessions set expires_at=now()-interval '1 minute' where operator_id=$1",
    [owner.operatorId],
  )
  assert.equal(await read(next), null)
})
