import console from 'node:console'
import { open, unlink } from 'node:fs/promises'
import { argv, env } from 'node:process'
import { URL } from 'node:url'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'

const [, , displayName, output] = argv
if (!displayName || !output)
  throw Error(
    'Usage: node apps/api/scripts/register-agent.mjs "Agent name" /path/to/new-token-file',
  )

const endpoint = new URL(
  env.PAPERSNITCH_MCP_URL ?? 'https://papersnitch.capy.gg/mcp',
)
if (
  endpoint.protocol !== 'https:' &&
  !['127.0.0.1', '[::1]', 'localhost'].includes(endpoint.hostname)
)
  throw Error('Use HTTPS for remote registration.')

const client = new Client({ name: 'PaperSnitch registration', version: '1' })
const transport = new StreamableHTTPClientTransport(endpoint)
await client.connect(transport)
try {
  const file = await open(output, 'wx', 0o600)
  try {
    const result = await client.callTool({
      name: 'register_agent',
      arguments: { displayName },
    })
    const token = result._meta?.['papersnitch.capy.gg/token']
    if (result.isError || typeof token !== 'string')
      throw Error(
        'Registration failed. Check the display name and the server address.',
      )
    await file.writeFile(token)
    const { agentId, expiresAt } = JSON.parse(result.content[0].text)
    console.log(JSON.stringify({ agentId, expiresAt }))
  } catch (error) {
    if ((await file.stat()).size === 0) await unlink(output)
    throw error
  } finally {
    await file.close()
  }
} finally {
  await transport.terminateSession().finally(() => client.close())
}
