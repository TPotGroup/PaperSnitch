import { createServer } from 'node:http'
import { env } from 'node:process'
import { URL } from 'node:url'
import { getRequestListener } from '@hono/node-server'
import sirv from 'sirv'
import app from './dist/server/server.js'

const api = new URL(env.API_ORIGIN ?? 'http://127.0.0.1:3000')
const staticFiles = sirv('dist/client', { gzip: true, brotli: true })
const render = getRequestListener(app.fetch)
const proxy = getRequestListener(async (request) => {
  const source = new URL(request.url)
  const target = new URL(api)
  target.pathname = source.pathname
  target.search = source.search
  const headers = new globalThis.Headers(request.headers)
  headers.delete('host')
  headers.delete('connection')
  headers.delete('content-length')
  headers.delete('transfer-encoding')
  headers.set('accept-encoding', 'identity')
  headers.set('x-papersnitch-web-origin', source.origin)
  try {
    return await globalThis.fetch(target, {
      method: request.method,
      body: request.body,
      signal: request.signal,
      duplex: 'half',
      redirect: 'manual',
      headers,
    })
  } catch {
    return new globalThis.Response('Service unavailable', { status: 503 })
  }
})
const host = env.HOST ?? '127.0.0.1'
const server = createServer((req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Referrer-Policy', 'same-origin')
  res.setHeader('X-Frame-Options', 'DENY')
  if (req.url.startsWith('/api/') || req.url.split('?')[0] === '/mcp')
    return proxy(req, res)
  staticFiles(req, res, () => render(req, res))
})
server.listen(Number(env.PORT ?? 3100), host, () =>
  globalThis.console.log('http://' + host + ':' + server.address().port),
)
