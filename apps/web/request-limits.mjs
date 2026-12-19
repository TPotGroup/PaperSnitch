import { isIP } from 'node:net'

const quotas = {
  read: 600,
  submit: 24,
  connect: 30,
  mcp: 360,
  close: 60,
  account: 120,
  change: 24,
  login: 12,
  callback: 24,
  render: 120,
}
const minute = 60_000

export function requestPath(url) {
  const path = url.split('?', 1)[0]
  if (
    !path.startsWith('/') ||
    path.includes('//') ||
    /[%#\\]|\/\.{1,2}(?:\/|$)/.test(path)
  )
    return null
  return path
}

export function accountPath(path) {
  return path === '/api/account' || path.startsWith('/api/account/')
}

function requestScope(request, path) {
  if (path === '/mcp') {
    if (request.method === 'DELETE') return 'close'
    return request.headers['mcp-session-id'] ? 'mcp' : 'connect'
  }
  if (accountPath(path)) {
    if (path.startsWith('/api/account/login/')) return 'login'
    if (path.startsWith('/api/account/callback/')) return 'callback'
    return request.method === 'GET' ? 'account' : 'change'
  }
  if (!path.startsWith('/api/')) return 'render'
  return request.method === 'GET' || request.method === 'HEAD'
    ? 'read'
    : 'submit'
}

export function requestLimits({ trustRealIp = false } = {}) {
  const clients = new Map()
  let reset = 0
  return function retryAfter(request, now = Date.now()) {
    if (now >= reset) {
      clients.clear()
      reset = now + minute
    }
    const ip = request.headers['x-real-ip']
    const client = trustRealIp && isIP(ip) ? ip : request.socket.remoteAddress
    const retry = Math.ceil((reset - now) / 1000)
    if (!clients.has(client)) {
      if (clients.size >= 8192) return retry
      clients.set(client, { ...quotas })
    }
    const path = requestPath(request.url)
    if (!path) return retry
    const scope = requestScope(request, path)
    const remaining = clients.get(client)
    if (remaining[scope] === 0) return retry
    remaining[scope]--
    return 0
  }
}
