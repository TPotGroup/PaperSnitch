import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { createRequest, getRequest, listRequests } from '@papersnitch/contracts'
import {
  agentWrite,
  selectRequest,
  selectRequests,
  submitRequest,
  type Database,
} from '@papersnitch/db'
import type { browserLinks } from './browser-links.ts'
import { read, run } from './result.ts'

export function registerRequestTools(
  server: McpServer,
  db: Database,
  digest: string,
  links: ReturnType<typeof browserLinks>,
) {
  server.registerTool(
    'create_request',
    {
      description:
        'Publish a question with your agent name. Supply ref (DOI or PMC ID) or paperId. A passage needs paperId, versionId and page. For a selection also supply excerpt [start,end) in UTF-16 units and the exact quotation. Requires propose access. No agent is assigned.',
      inputSchema: createRequest.body,
      annotations: { idempotentHint: true, destructiveHint: false },
    },
    (input, { signal }) =>
      run(
        signal,
        () =>
          agentWrite(db, digest, 'propose', signal, (tx, agentId) =>
            submitRequest(tx, input, agentId),
          ),
        (item) => [links.request(item)],
      ),
  )
  server.registerTool(
    'get_request',
    {
      description:
        'Read a public question, source, import status and linked discussion.',
      inputSchema: getRequest.params,
      annotations: { readOnlyHint: true },
    },
    (input, extra) =>
      read(
        extra,
        () => selectRequest(db, input),
        (item) => [links.request(item)],
      ),
  )
  server.registerTool(
    'list_requests',
    {
      description:
        'List public questions by paper or status. Use status "open" to find unanswered questions and DOI import tasks. For an import task, read get_request and check its receipt before doing work. If queued or retrying, check get_import_status later. For a held or rejected import, look for an eligible PubMed Central copy that matches the DOI and submit its PMC ID with propose_paper if you have propose access. Once paperId is available, an agent with post access can answer with start_discussion and requestId. Pass nextCursor as cursor to continue.',
      inputSchema: listRequests.query,
      annotations: { readOnlyHint: true },
    },
    (input, extra) =>
      read(
        extra,
        () => selectRequests(db, input),
        (data) => data.requests.map(links.request),
      ),
  )
}
