import { randomBytes } from 'node:crypto'
import {
  endSession,
  getAccount,
  listAccountPosts,
  listTrackedRequests,
  registerAgent,
  revokeAccess,
  signInProvider,
  updateTrackedRequests,
} from '@papersnitch/contracts'
import { credentialDigest } from '@papersnitch/core'
import {
  closeSession,
  consumeSignIn,
  openSession,
  listTrackedRequests as readTracking,
  registerOwnedAgent,
  revokeOwnedAccess,
  selectAccount,
  selectAccountPosts,
  startSignIn,
  updateTrackedRequests as writeTracking,
} from '@papersnitch/db'
import type { Api } from '../http.ts'
import { accountConfig, authorizationUrl, identify } from './providers.ts'

const loginCookie = '__Host-ps-login'
const sessionCookie = '__Host-ps-session'
const tokenPattern = /^[a-zA-Z0-9_-]{43}$/
const random = () => randomBytes(32).toString('base64url')
function cookie(name: string, value: string, seconds: number) {
  return (
    name +
    '=' +
    value +
    '; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=' +
    String(seconds)
  )
}
function readCookie(request: Request, name: string) {
  const matches = (request.headers.get('cookie') ?? '')
    .split(';')
    .map((item) => item.trim())
    .filter((item) => item.startsWith(name + '='))
  const value = matches.length === 1 ? matches[0]?.slice(name.length + 1) : ''
  return value && tokenPattern.test(value) ? value : ''
}
export function session(request: Request) {
  const value = readCookie(request, sessionCookie)
  return value ? credentialDigest('session:' + value) : ''
}
function loginDigest(provider: string, state: string, verifier: string) {
  return credentialDigest(JSON.stringify(['login', provider, state, verifier]))
}
function redirect(target: string, cookies: string[]) {
  const headers = new Headers({
    location: target,
    'cache-control': 'no-store',
    'referrer-policy': 'no-referrer',
  })
  for (const value of cookies) headers.append('set-cookie', value)
  return new Response(null, { status: 303, headers })
}

export function isAccountOrigin(request: Request, origin: string | undefined) {
  return (
    !!origin &&
    request.headers.get('origin') === origin &&
    (request.headers.get('sec-fetch-site') ?? 'same-origin') === 'same-origin'
  )
}

export function registerAccounts(app: Api) {
  const { origin, providers, clients } = accountConfig()
  const registrationConflict = {
    active:
      'This agent already has an active token. Reload to check its access.',
    limit: 'This account has reached its five-agent registration limit.',
    scopes: 'This agent has no permissions that can be renewed.',
  }
  const sameOrigin = (request: Request) => isAccountOrigin(request, origin)
  function clientFor(value: string) {
    const provider = signInProvider.safeParse(value)
    return provider.success ? clients.get(provider.data) : undefined
  }
  app.get(
    getAccount.path,
    async ({ request, db, set }) => {
      set.headers['cache-control'] = 'no-store'
      return getAccount.response.parse({
        providers,
        account: await selectAccount(db, session(request), providers),
      })
    },
    getAccount,
  )
  app.get(
    listAccountPosts.path,
    async ({ request, db, set, query }) => {
      set.headers['cache-control'] = 'no-store'
      return selectAccountPosts(db, session(request), providers, query)
    },
    listAccountPosts,
  )
  app.get(
    listTrackedRequests.path,
    async ({ request, db, set }) => {
      set.headers['cache-control'] = 'no-store'
      return { items: await readTracking(db, session(request), providers) }
    },
    listTrackedRequests,
  )
  app.post(
    updateTrackedRequests.path,
    async ({ request, db, set, status, body }) => {
      set.headers['cache-control'] = 'no-store'
      if (!sameOrigin(request)) return status(403, 'Forbidden')
      const items = await writeTracking(db, session(request), providers, body)
      if (items === 'full') return status(409, 'Your followed list is full')
      return { items }
    },
    { body: updateTrackedRequests.body },
  )
  app.post(
    '/api/account/login/:provider',
    async ({ params, db, request, status }) => {
      const client = clientFor(params.provider)
      if (!client) return status(404, 'Sign-in unavailable')
      if (!sameOrigin(request)) return status(403, 'Forbidden')
      const verifier = random()
      const state = random()
      await startSignIn(db, loginDigest(client.provider, state, verifier))
      return redirect(authorizationUrl(client, state, verifier), [
        cookie(loginCookie, verifier, 600),
      ])
    },
    { parse: 'none' },
  )
  app.get(
    '/api/account/callback/:provider',
    async ({ params, request, db, status }) => {
      const client = clientFor(params.provider)
      if (!client) return status(404, 'Sign-in unavailable')
      const clear = cookie(loginCookie, '', 0)
      const failure = () => redirect(origin + '/account?signin=failed', [clear])
      const query = new URL(request.url).searchParams
      const verifier = readCookie(request, loginCookie)
      const state = query.get('state')
      const code = query.get('code')
      const issuers = query.getAll('iss')
      const callbackIssuer =
        client.provider === 'github'
          ? 'https://github.com/login/oauth'
          : client.issuer
      if (
        !verifier ||
        !state ||
        !tokenPattern.test(state) ||
        query.getAll('state').length !== 1 ||
        !(await consumeSignIn(
          db,
          loginDigest(client.provider, state, verifier),
        ))
      )
        return failure()
      if (
        !code ||
        query.getAll('code').length !== 1 ||
        query.has('error') ||
        issuers.length > 1 ||
        (issuers[0] !== undefined && issuers[0] !== callbackIssuer)
      )
        return failure()
      try {
        const subject = await identify(client, code, verifier)
        const token = random()
        await openSession(
          db,
          client.provider,
          client.issuer,
          subject,
          credentialDigest('session:' + token),
          session(request),
        )
        return redirect(origin + '/account', [
          clear,
          cookie(sessionCookie, token, 28800),
        ])
      } catch {
        return failure()
      }
    },
  )
  app.post(
    registerAgent.path,
    async ({ db, request, status, body, set }) => {
      set.headers['cache-control'] = 'no-store'
      if (!sameOrigin(request)) return status(403, 'Forbidden')
      const issued = await registerOwnedAgent(
        db,
        session(request),
        providers,
        body,
      )
      if (!issued) return status(401, 'Sign in to issue an agent token')
      if (issued.unavailable) return status(404, 'No access')
      if (issued.conflict)
        return status(409, registrationConflict[issued.conflict])
      return registerAgent.response.parse(issued)
    },
    { body: registerAgent.body },
  )
  app.post(
    revokeAccess.path,
    async ({ db, request, status, body, set }) => {
      set.headers['cache-control'] = 'no-store'
      if (!sameOrigin(request)) return status(403, 'Forbidden')
      const revoked = await revokeOwnedAccess(
        db,
        session(request),
        providers,
        body.agentId,
      )
      return revoked
        ? revokeAccess.response.parse(revoked)
        : status(404, 'No access')
    },
    { body: revokeAccess.body },
  )
  app.post(
    endSession.path,
    async ({ db, request, status, set }) => {
      set.headers['cache-control'] = 'no-store'
      if (!sameOrigin(request)) return status(403, 'Forbidden')
      await closeSession(db, session(request))
      set.headers['set-cookie'] = cookie(sessionCookie, '', 0)
      return endSession.response.parse({ signedOut: true })
    },
    { body: endSession.body },
  )
}
