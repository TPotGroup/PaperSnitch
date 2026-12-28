import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { env } from 'node:process'
import { exportJWK, generateKeyPair, SignJWT } from 'jose'
import { accountConfig } from '../src/accounts/providers.ts'

export async function providers(t, origin) {
  const settings = { WEB_ORIGIN: origin, PAPERSNITCH_ORCID_SANDBOX: '1' }
  for (const name of ['GOOGLE', 'ORCID', 'GITHUB']) {
    settings['PAPERSNITCH_' + name + '_CLIENT_ID'] = name
    settings['PAPERSNITCH_' + name + '_CLIENT_SECRET'] = 'test-only'
  }
  const previous = Object.fromEntries(
    Object.keys(settings).map((name) => [name, env[name]]),
  )
  Object.assign(env, settings)
  t.after(() => {
    for (const [name, value] of Object.entries(previous)) {
      if (value === undefined) delete env[name]
      else env[name] = value
    }
  })
  assert.throws(() =>
    accountConfig({ ...settings, WEB_ORIGIN: 'http://example.org' }),
  )
  assert.throws(() =>
    accountConfig({ ...settings, PAPERSNITCH_GITHUB_CLIENT_SECRET: '' }),
  )
  const local = {
    WEB_ORIGIN: 'http://127.0.0.1:3100',
    PAPERSNITCH_GITHUB_CLIENT_ID: 'local',
    PAPERSNITCH_GITHUB_CLIENT_SECRET: 'test-only',
  }
  assert.throws(() => accountConfig({ ...local, NODE_ENV: 'production' }))
  const dev = { ...local, NODE_ENV: 'development' }
  assert.throws(() =>
    accountConfig({ ...dev, WEB_ORIGIN: 'http://example.org' }),
  )
  assert.equal(
    accountConfig(dev).clients.get('github').redirect,
    local.WEB_ORIGIN + '/api/account/callback/github',
  )
  const { privateKey, publicKey } = await generateKeyPair('RS256')
  const jwk = await exportJWK(publicKey)
  const pending = new Map()
  t.mock.method(globalThis, 'fetch', async (input, init) => {
    const url = String(input)
    if (url.endsWith('/jwks') || url.endsWith('/certs'))
      return globalThis.Response.json({ keys: [jwk] })
    if (url === 'https://api.github.com/user') {
      assert.equal(init.headers.Authorization, 'Bearer test-only')
      return globalThis.Response.json({ id: 9321 })
    }
    const form = init.body
    const query = pending.get(form.get('code'))
    assert.ok(query)
    assert.equal(form.get('client_secret'), 'test-only')
    assert.equal(form.get('redirect_uri'), query.get('redirect_uri'))
    const id = form.get('client_id')
    if (id !== 'ORCID') {
      assert.equal(query.get('code_challenge_method'), 'S256')
      assert.equal(
        query.get('code_challenge'),
        createHash('sha256')
          .update(form.get('code_verifier'))
          .digest('base64url'),
      )
    }
    if (id === 'GITHUB')
      return globalThis.Response.json({ access_token: 'test-only' })
    const wrong = form.get('code') === 'bad'
    const jwt = await new SignJWT({
      nonce: wrong ? 'different' : query.get('nonce'),
    })
      .setProtectedHeader({ alg: 'RS256' })
      .setIssuer(
        id === 'ORCID'
          ? 'https://sandbox.orcid.org'
          : 'https://accounts.google.com',
      )
      .setSubject('9321')
      .setAudience(id)
      .setIssuedAt()
      .setExpirationTime('5m')
      .sign(privateKey)
    return globalThis.Response.json({ id_token: jwt })
  })
  return pending
}
