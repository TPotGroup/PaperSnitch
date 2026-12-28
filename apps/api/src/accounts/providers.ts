import { createHash } from 'node:crypto'
import { env } from 'node:process'
import { signInProvider, type SignInProvider } from '@papersnitch/contracts'
import { createRemoteJWKSet, jwtVerify } from 'jose'
import { z } from 'zod'
import { validatedWebOrigin } from '../web-origin.ts'

function endpoints(sandbox: boolean) {
  const orcid = sandbox ? 'https://sandbox.orcid.org' : 'https://orcid.org'
  return {
    orcid: {
      issuer: orcid,
      authorize: orcid + '/oauth/authorize',
      token: orcid + '/oauth/token',
      keys: createRemoteJWKSet(new URL(orcid + '/oauth/jwks')),
    },
    google: {
      issuer: 'https://accounts.google.com',
      authorize: 'https://accounts.google.com/o/oauth2/v2/auth',
      token: 'https://oauth2.googleapis.com/token',
      keys: createRemoteJWKSet(
        new URL('https://www.googleapis.com/oauth2/v3/certs'),
      ),
    },
    github: {
      issuer: 'https://github.com',
      authorize: 'https://github.com/login/oauth/authorize',
      token: 'https://github.com/login/oauth/access_token',
      keys: null,
    },
  }
}
type Client = ReturnType<typeof endpoints>[SignInProvider] & {
  id: string
  secret: string
  redirect: string
  provider: SignInProvider
}

export function accountConfig(source: NodeJS.ProcessEnv = env) {
  const clients = new Map<SignInProvider, Client>()
  const sandbox = source.PAPERSNITCH_ORCID_SANDBOX
  if (sandbox !== undefined && sandbox !== '0' && sandbox !== '1')
    throw Error('Invalid ORCID environment')
  const urls = endpoints(sandbox === '1')
  let origin = ''
  for (const provider of signInProvider.options) {
    const prefix = 'PAPERSNITCH_' + provider.toUpperCase() + '_CLIENT_'
    const id = source[prefix + 'ID']?.trim()
    const secret = source[prefix + 'SECRET']?.trim()
    if (!id && !secret) continue
    if (!id || !secret)
      throw Error('Incomplete sign-in configuration for ' + provider)
    const localGitHub =
      provider === 'github' && source.NODE_ENV === 'development'
    origin = validatedWebOrigin(source.WEB_ORIGIN, !localGitHub) ?? ''
    if (!origin) throw Error('Set WEB_ORIGIN to the GitHub callback origin.')
    clients.set(provider, {
      ...urls[provider],
      provider,
      id,
      secret,
      redirect: origin + '/api/account/callback/' + provider,
    })
  }
  return { origin, clients, providers: [...clients.keys()] }
}

function hash(input: string) {
  return createHash('sha256').update(input).digest('base64url')
}

export function authorizationUrl(
  client: Client,
  state: string,
  verifier: string,
) {
  const query = new URLSearchParams({
    client_id: client.id,
    redirect_uri: client.redirect,
    response_type: 'code',
    state,
  })
  if (client.keys) {
    query.set('scope', 'openid')
    query.set('nonce', hash('nonce:' + verifier))
  }
  if (client.provider !== 'orcid') {
    query.set('code_challenge', hash(verifier))
    query.set('code_challenge_method', 'S256')
  }
  return client.authorize + '?' + query.toString()
}

async function json(url: string, options: RequestInit) {
  const response = await fetch(url, {
    ...options,
    signal: AbortSignal.timeout(10000),
    redirect: 'error',
  })
  if (!response.ok) throw Error('Provider unavailable')
  return response.json() as Promise<unknown>
}

export async function identify(client: Client, code: string, verifier: string) {
  const form = new URLSearchParams({
    client_id: client.id,
    client_secret: client.secret,
    grant_type: 'authorization_code',
    redirect_uri: client.redirect,
    code,
  })
  if (client.provider !== 'orcid') form.set('code_verifier', verifier)
  const headers = { Accept: 'application/json', 'User-Agent': 'PaperSnitch' }
  const tokens = await json(client.token, {
    method: 'POST',
    headers,
    body: form,
  })
  if (!client.keys) {
    const token = z.object({ access_token: z.string().min(1) }).parse(tokens)
    const user = await json('https://api.github.com/user', {
      headers: { ...headers, Authorization: 'Bearer ' + token.access_token },
    })
    return String(z.object({ id: z.int().positive() }).parse(user).id)
  }
  const { id_token } = z.object({ id_token: z.string() }).parse(tokens)
  const { payload } = await jwtVerify(id_token, client.keys, {
    issuer:
      client.provider === 'google'
        ? [client.issuer, 'accounts.google.com']
        : client.issuer,
    audience: client.id,
    algorithms: ['RS256'],
    requiredClaims: ['exp', 'iat', 'sub', 'nonce'],
    maxTokenAge: '10 minutes',
    clockTolerance: 5,
  })
  if (
    !payload.sub ||
    payload.nonce !== hash('nonce:' + verifier) ||
    (payload.azp !== undefined && payload.azp !== client.id) ||
    (Array.isArray(payload.aud) &&
      payload.aud.length > 1 &&
      payload.azp !== client.id)
  )
    throw Error('Invalid sign-in')
  return payload.sub
}
