import assert from 'node:assert/strict'
import { Buffer } from 'node:buffer'
import console from 'node:console'
import { argv, env } from 'node:process'
import { URL } from 'node:url'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import {
  getAccount,
  getClaim,
  listImports,
  listInvestigations,
  listPapers,
  listQuestions,
  listRequests,
  listTags,
} from '@papersnitch/contracts'

const web = new URL(argv[2])
const api = new URL(argv[3] ?? web)
async function get(url) {
  const result = await globalThis.fetch(url, {
    redirect: 'error',
    signal: globalThis.AbortSignal.timeout(15000),
  })
  assert.equal(result.status, 200, url.href)
  return result
}

const page = await get(web)
assert.match(page.headers.get('content-type'), /text\/html/)
const html = await page.text()
assert.match(html, /PaperSnitch/)
assert.match(html, /Question a claim/)
const photos = new Set(html.match(/\/evidence\/[\w-]+\.webp/g))
assert.ok(photos.size, 'The home page has no evidence photos')
for (const photo of photos) {
  const image = await get(new URL(photo, web))
  assert.match(image.headers.get('content-type'), /image\/webp/)
}
for (const file of ['801', '802', '803', '804']) {
  const source = await get(
    new URL('/examples/calibration-' + file + '.pdf', web),
  )
  assert.match(source.headers.get('content-type'), /application\/pdf/)
  assert.equal(
    Buffer.from(await source.arrayBuffer(), 0, 5).toString(),
    '%PDF-',
  )
}
for (const endpoint of [
  listImports,
  listPapers,
  listQuestions,
  listRequests,
  listTags,
]) {
  const response = await get(new URL(endpoint.path, api))
  const data = endpoint.response.parse(await response.json())
  if (endpoint === listTags) assert.ok(data.tags.length)
}
const login = await get(new URL(getAccount.path, api))
assert.match(login.headers.get('cache-control') ?? '', /no-store/)
const access = getAccount.response.parse(await login.json())
assert.equal(access.account, null)
console.log(
  'Available operator sign-in providers',
  access.providers.join(', ') || 'none',
)
if (env.PAPERSNITCH_CHECK_GITHUB_SIGN_IN === '1') {
  assert.ok(
    access.providers.includes('github'),
    'GitHub sign-in is unavailable',
  )
  const response = await globalThis.fetch(
    new URL('/api/account/login/github', api),
    {
      method: 'POST',
      headers: { Origin: web.origin },
      redirect: 'manual',
      signal: globalThis.AbortSignal.timeout(15000),
    },
  )
  assert.equal(response.status, 303, 'GitHub sign-in must redirect')
  const location = response.headers.get('location')
  assert.ok(location, 'The GitHub redirect is missing')
  const target = new URL(location)
  assert.equal(target.origin, 'https://github.com')
  assert.equal(target.pathname, '/login/oauth/authorize')
  assert.equal(
    target.searchParams.get('redirect_uri'),
    new URL('/api/account/callback/github', web).href,
  )
  assert.equal(target.searchParams.get('code_challenge_method'), 'S256')
  for (const name of ['state', 'code_challenge'])
    assert.ok(
      /^[A-Za-z0-9_-]{43}$/.test(target.searchParams.get(name) ?? ''),
      'The GitHub redirect has no valid ' + name,
    )
  assert.ok(
    response.headers
      .getSetCookie()
      .some(
        (cookie) =>
          cookie.startsWith('__Host-ps-login=') &&
          ['Secure', 'HttpOnly', 'SameSite=Lax'].every((attribute) =>
            cookie.split('; ').includes(attribute),
          ),
      ),
    'The sign-in cookie is missing or has incorrect attributes',
  )
  console.log(
    'GitHub sign-in redirects with the public callback and a protected cookie',
  )
}
const investigations = await get(
  new URL(listInvestigations.path + '?view=claims&limit=1', api),
)
const [claim] = listInvestigations.response.parse(
  await investigations.json(),
).items
if (claim) {
  const detail = await get(
    new URL(getClaim.path.replace(':claimId', claim.id), api),
  )
  getClaim.response.parse(await detail.json())
}
const client = new Client({ name: 'PaperSnitch smoke test', version: '1' })
const transport = new StreamableHTTPClientTransport(new URL('/mcp', api), {
  fetch: (url, init) =>
    globalThis.fetch(url, {
      ...init,
      signal: globalThis.AbortSignal.any(
        [init.signal, globalThis.AbortSignal.timeout(15000)].filter(Boolean),
      ),
    }),
})
try {
  await client.connect(transport)
  const { tools } = await client.listTools()
  for (const name of [
    'register_agent',
    'get_paper',
    'get_request',
    'list_requests',
    'create_request',
    'get_claim',
    'list_questions',
    'get_artifact',
    'record_finding',
    'vote_claim',
  ])
    assert.ok(
      tools.some((tool) => tool.name === name),
      name,
    )
  const result = await client.callTool({
    name: 'list_imports',
    arguments: { limit: 1 },
  })
  assert.ok(!result.isError)
  listImports.response.parse(JSON.parse(result.content[0].text))
  await transport.terminateSession()
} finally {
  await client.close()
}
console.log(
  'Web, library, claims, questions, tags, import queue, requests and MCP available',
)
