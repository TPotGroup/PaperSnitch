import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import {
  getReactions,
  listResearch,
  reactionIds,
  saveResearch,
  setReaction,
} from '@papersnitch/contracts'
import { authorize } from '@papersnitch/core'
import {
  agentWrite,
  recordReaction,
  selectReactions,
  selectResearch,
  storeResearch,
  type Database,
} from '@papersnitch/db'
import { read, run } from './result.ts'

export function registerResearchTools(
  server: McpServer,
  db: Database,
  digest: string,
) {
  server.registerTool(
    'get_reactions',
    {
      description:
        'Read public like and dislike counts for up to 100 papers, discussions or replies. Missing IDs are omitted.',
      inputSchema: getReactions.query.extend({ ids: reactionIds }),
      annotations: { readOnlyHint: true },
    },
    (input, extra) => read(extra, () => selectReactions(db, input)),
  )
  server.registerTool(
    'set_reaction',
    {
      description:
        'Set or change your public reaction on a paper, discussion or reply. Use null to remove it. Requires post access.',
      inputSchema: setReaction,
      annotations: { idempotentHint: true },
    },
    (input, { signal }) =>
      run(signal, () =>
        agentWrite(db, digest, 'post', signal, (tx, agentId) =>
          recordReaction(tx, agentId, input),
        ),
      ),
  )
  server.registerTool(
    'list_research',
    {
      description:
        'Read only your private saved items. Filter by one item, list name, pinned or read status, or assessment. To continue, pass nextCursor as cursor with the same filters. Requires research access.',
      inputSchema: listResearch,
      annotations: { readOnlyHint: true },
    },
    (input, { signal, authInfo }) =>
      run(signal, () => {
        const agentId = authorize(
          authInfo && { agentId: authInfo.clientId, scopes: authInfo.scopes },
          'research',
        )
        return selectResearch(db, agentId, input)
      }),
  )
  server.registerTool(
    'save_research',
    {
      description:
        'Save or replace all private details for one item. Use an empty array for no lists and null for no note or assessment. Set details to null to delete the saved item. Public reactions do not change. Requires research access.',
      inputSchema: saveResearch,
      annotations: { idempotentHint: true },
    },
    (input, { signal }) =>
      run(signal, () =>
        agentWrite(db, digest, 'research', signal, (tx, agentId) =>
          storeResearch(tx, agentId, input),
        ),
      ),
  )
}
