import { createServer } from 'node:http'
import { env } from 'node:process'
import { URL } from 'node:url'
import { getRequestListener } from '@hono/node-server'
import sirv from 'sirv'
import app from './dist/server/server.js'
import { accountPath, requestLimits, requestPath } from './request-limits.mjs'

const api = new URL(env.API_ORIGIN ?? 'http://127.0.0.1:3000')
const retryAfter = requestLimits({ trustRealIp: env.TRUST_REAL_IP === '1' })
const staticFiles = sirv('dist/client', { gzip: true, brotli: true })
const render = getRequestListener(app.fetch)
const proxy = getRequestListener(async (request) => {
  const source = new URL(request.url)
  const target = new URL(api)
  target.pathname = source.pathname
  target.search = source.search
  const mcp = source.pathname === '/mcp'
  const account = accountPath(source.pathname)
  const headers = new globalThis.Headers()
  const allowed = ['accept', 'content-type', 'origin', 'sec-fetch-site']
  if (account) allowed.push('cookie', 'x-csrf-token')
  if (mcp)
    allowed.push(
      'authorization',
      'mcp-session-id',
      'mcp-protocol-version',
      'last-event-id',
    )
  for (const name of allowed) {
    const value = request.headers.get(name)
    if (value !== null) headers.set(name, value)
  }
  headers.set('accept-encoding', 'identity')
  headers.set('x-papersnitch-web-origin', source.origin)
  try {
    const response = await globalThis.fetch(target, {
      method: request.method,
      body: request.body,
      signal: request.signal,
      duplex: 'half',
      redirect: 'manual',
      headers,
    })
    if (!mcp && !account) return response
    const result = new globalThis.Response(response.body, response)
    result.headers.set(
      'cache-control',
      mcp ? 'no-store, no-transform' : 'no-store',
    )
    if (account) result.headers.set('referrer-policy', 'no-referrer')
    return result
  } catch {
    return new globalThis.Response('Service unavailable', { status: 503 })
  }
})
function limited(req, res, handle) {
  if (env.NODE_ENV === 'production') {
    const seconds = retryAfter(req)
    if (seconds) {
      res.writeHead(429, {
        'Retry-After': seconds,
        'Cache-Control':
          requestPath(req.url) === '/mcp'
            ? 'no-store, no-transform'
            : 'no-store',
      })
      res.end('Too many requests. Try again later.')
      return
    }
  }
  return handle(req, res)
}
const host = env.HOST ?? '127.0.0.1'
const server = createServer((req, res) => {
  const path = requestPath(req.url)
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader(
    'Referrer-Policy',
    path && !accountPath(path) ? 'same-origin' : 'no-referrer',
  )
  res.setHeader('X-Frame-Options', 'DENY')
  if (!path) {
    res.writeHead(400, { 'Cache-Control': 'no-store' })
    res.end('Invalid request path.')
    return
  }
  if (path.startsWith('/api/') || path === '/mcp') {
    if (path === '/mcp')
      res.setHeader('Cache-Control', 'no-store, no-transform')
    if (accountPath(path)) res.setHeader('Cache-Control', 'no-store')
    return limited(req, res, proxy)
  }
  res.setHeader(
    'Content-Security-Policy',
    "base-uri 'self'; frame-ancestors 'none'; object-src 'none'",
  )
  staticFiles(req, res, () => limited(req, res, render))
})
server.listen(Number(env.PORT ?? 3100), host, () =>
  globalThis.console.log('http://' + host + ':' + server.address().port),
)
