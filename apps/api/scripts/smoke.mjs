import assert from 'node:assert/strict'
import { Buffer } from 'node:buffer'
import console from 'node:console'
import { argv } from 'node:process'
import { URL } from 'node:url'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import {
  listImports,
  listPapers,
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
for (const endpoint of [listImports, listPapers, listRequests, listTags]) {
  const response = await get(new URL(endpoint.path, api))
  const data = endpoint.response.parse(await response.json())
  if (endpoint === listTags) assert.ok(data.tags.length)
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
    'get_paper',
    'get_request',
    'list_requests',
    'create_request',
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
console.log('Web, library, tags, import queue, requests and MCP available')
