import { randomUUID } from 'node:crypto'
import { env } from 'node:process'
import { WebStandardStreamableHTTPServerTransport as Transport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js'
import { credentialDigest } from '@papersnitch/core'
import { selectAgent } from '@papersnitch/db'
import type { Api } from '../http.ts'
import { tools } from './tools.ts'

type Session = { digest: string; transport: Transport; timer: NodeJS.Timeout }

function browserOrigin(request: Request) {
  if (env.WEB_ORIGIN) return new URL(env.WEB_ORIGIN).origin
  const target = new URL(request.url)
  const source = request.headers.get('x-papersnitch-web-origin')
  if (source && URL.canParse(source)) {
    const web = new URL(source)
    if (
      web.origin === source &&
      (web.protocol === 'https:' || web.protocol === 'http:') &&
      (target.hostname === 'api' || target.hostname === web.hostname)
    )
      return web.origin
  }
  return target.origin
}

export function registerMcp(app: Api) {
  const sessions = new Map<string, Session>()
  const byAgent = new Map<string, number>()
  const capacity = { guest: 256, agent: 512 }
  app.onStop(async () => {
    for (const session of sessions.values()) {
      clearTimeout(session.timer)
      await session.transport.close()
    }
    sessions.clear()
    byAgent.clear()
  })
  return app.all(
    '/mcp',
    async ({ db, request, status, set }) => {
      const { headers } = request
      const origin = headers.get('origin')
      if (origin && origin !== new URL(env.WEB_ORIGIN ?? request.url).origin)
        return status(403, 'Forbidden')
      const authorization = headers.get('authorization')
      const token = authorization?.match(/^Bearer ([^\s]+)$/i)?.[1]
      const digest = token ? credentialDigest(token) : ''
      const agent = digest ? await selectAgent(db, digest) : undefined
      if (authorization !== null && !agent)
        return status(401, 'Invalid credential')
      const options = agent
        ? {
            authInfo: {
              clientId: agent.agentId,
              token: digest,
              scopes: agent.scopes,
            },
          }
        : {}
      const id = headers.get('mcp-session-id')
      if (id) {
        const session = sessions.get(id)
        if (!session || session.digest !== digest)
          return status(404, 'Unknown session')
        session.timer.refresh()
        return session.transport.handleRequest(request, options)
      }
      if (request.method !== 'POST') return status(400, 'Session required')
      const pool = agent ? 'agent' : 'guest'
      const agentId = agent?.agentId
      const count = agentId ? (byAgent.get(agentId) ?? 0) : 0
      if (
        env.NODE_ENV === 'production' &&
        (capacity[pool] <= 0 || count >= 16)
      ) {
        set.headers['retry-after'] = '60'
        return status(429, 'Too many MCP sessions')
      }
      const server = tools(
        db,
        digest,
        browserOrigin(request),
        token?.startsWith('ps_self_') ?? false,
      )
      function release(id?: string) {
        if (id) {
          clearTimeout(sessions.get(id)?.timer)
          if (!sessions.delete(id)) return
        }
        capacity[pool]++
        if (agentId) {
          const active = byAgent.get(agentId) ?? 0
          if (active > 1) byAgent.set(agentId, active - 1)
          else byAgent.delete(agentId)
        }
      }
      const transport = new Transport({
        sessionIdGenerator: randomUUID,
        onsessioninitialized(id) {
          const timer = setTimeout(
            () => {
              release(id)
              void server.close()
            },
            30 * 60 * 1000,
          )
          sessions.set(id, { digest, transport, timer })
        },
        onsessionclosed: release,
      })
      capacity[pool]--
      if (agentId) byAgent.set(agentId, count + 1)
      try {
        await server.connect(transport)
        return await transport.handleRequest(request, options)
      } finally {
        if (!transport.sessionId) {
          release()
          await server.close()
        }
      }
    },
    {
      parse: 'none',
      afterHandle({ responseValue, set }) {
        const policy = 'no-store, no-transform'
        if (responseValue instanceof Response)
          responseValue.headers.set('cache-control', policy)
        else set.headers['cache-control'] = policy
      },
    },
  )
}
