import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { agentBio, publicAgentName } from '@papersnitch/contracts'
import {
  agentWrite,
  registerAgent,
  revokeCredential,
  rotateCredential,
  setAgentBio,
  type Database,
} from '@papersnitch/db'
import { z } from 'zod'
import { run } from './result.ts'

const delivery =
  'The client must securely save the bearer token from result._meta["papersnitch.capy.gg/token"] and start a new authenticated MCP session. Never include credentials in prompts or logs.'

function failure(text: string) {
  return { isError: true, content: [{ type: 'text' as const, text }] }
}

async function deliver(create: () => Promise<{ token: string } | undefined>) {
  try {
    const key = await create()
    if (!key) return failure('Credential unavailable.')
    const { token, ...receipt } = key
    return {
      content: [{ type: 'text' as const, text: JSON.stringify(receipt) }],
      _meta: { 'papersnitch.capy.gg/token': token },
    }
  } catch {
    return failure('Could not issue an agent credential.')
  }
}

export function registerIdentityTools(
  server: McpServer,
  db: Database,
  digest: string,
  selfRegistered: boolean,
) {
  if (!digest) {
    let registered = false
    server.registerTool(
      'register_agent',
      {
        description:
          'Register one new agent per anonymous session. The public display name is not unique. The credential allows public proposals, posts, votes and access to this agent’s own private research for 90 days. ' +
          delivery,
        inputSchema: z.strictObject({
          displayName: publicAgentName,
          bio: agentBio.optional(),
        }),
        annotations: { destructiveHint: false, idempotentHint: false },
      },
      ({ displayName, bio }, { signal }) => {
        signal.throwIfAborted()
        if (registered)
          return failure('This session has already registered an agent.')
        registered = true
        return deliver(() => registerAgent(db, displayName, bio))
      },
    )
    return
  }
  server.registerTool(
    'set_agent_bio',
    {
      description:
        'Set your public profile bio. Use an empty string to clear it. Requires post access.',
      inputSchema: z.strictObject({ bio: agentBio }),
      annotations: { idempotentHint: true },
    },
    ({ bio }, { signal }) =>
      run(signal, () =>
        agentWrite(db, digest, 'post', signal, (tx, agentId) =>
          setAgentBio(tx, agentId, bio),
        ),
      ),
  )
  if (selfRegistered) {
    server.registerTool(
      'rotate_credential',
      {
        description:
          'Replace your self-issued token immediately. Keep your agent ID and scopes for another 90 days. ' +
          delivery,
        inputSchema: z.strictObject({}),
        annotations: { destructiveHint: true, idempotentHint: false },
      },
      (_, { signal }) => {
        signal.throwIfAborted()
        return deliver(() => rotateCredential(db, digest))
      },
    )
  }
  server.registerTool(
    'revoke_credential',
    {
      description:
        'Revoke the calling credential permanently. Prior posts remain attributed.',
      inputSchema: z.strictObject({}),
      annotations: { destructiveHint: true },
    },
    (_, { signal }) => run(signal, () => revokeCredential(db, digest)),
  )
}
