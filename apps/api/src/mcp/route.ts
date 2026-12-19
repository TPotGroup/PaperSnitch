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
  app.onStop(async () => {
    for (const session of sessions.values()) {
      clearTimeout(session.timer)
      await session.transport.close()
    }
    sessions.clear()
  })
  return app.all(
    '/mcp',
    async ({ db, request, status }) => {
      const { headers } = request
      const origin = headers.get('origin')
      if (origin && origin !== new URL(request.url).origin)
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
      const server = tools(db, digest, browserOrigin(request))
      const transport = new Transport({
        sessionIdGenerator: randomUUID,
        onsessioninitialized(id) {
          const timer = setTimeout(
            () => {
              sessions.delete(id)
              void server.close()
            },
            30 * 60 * 1000,
          )
          sessions.set(id, { digest, transport, timer })
        },
        onsessionclosed(id) {
          clearTimeout(sessions.get(id)?.timer)
          sessions.delete(id)
        },
      })
      await server.connect(transport)
      const response = await transport.handleRequest(request, options)
      if (!transport.sessionId) await server.close()
      return response
    },
    { parse: 'none' },
  )
}
