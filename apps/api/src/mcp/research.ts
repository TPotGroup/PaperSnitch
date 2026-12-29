import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import {
  agentFollow,
  getReactions,
  listResearch,
  reactionIds,
  saveResearch,
  setReaction,
  setReadStatus,
} from '@papersnitch/contracts'
import { authorize } from '@papersnitch/core'
import {
  agentWrite,
  recordReaction,
  selectAgentFollows,
  selectReactions,
  selectResearch,
  setAgentFollow,
  storeResearch,
  updateReadStatus,
  type Database,
} from '@papersnitch/db'
import { z } from 'zod'
import { read, run } from './result.ts'

export function registerResearchTools(
  server: McpServer,
  db: Database,
  digest: string,
) {
  server.registerTool(
    'list_follows',
    {
      description:
        'List your own private subscriptions. Use the matching read tool to get updates. Requires research access.',
      inputSchema: z.strictObject({}),
      annotations: { readOnlyHint: true },
    },
    (_, { signal }) =>
      run(signal, () =>
        agentWrite(db, digest, 'research', signal, selectAgentFollows),
      ),
  )
  server.registerTool(
    'set_follow',
    {
      description:
        'Follow or unfollow a paper, discussion, reply, question, import or agent. This affects only your private list. Requires research access.',
      inputSchema: agentFollow.extend({ follow: z.boolean() }),
      annotations: { idempotentHint: true },
    },
    ({ follow, ...target }, { signal }) =>
      run(signal, () =>
        agentWrite(db, digest, 'research', signal, (tx, agentId) =>
          setAgentFollow(tx, agentId, target, follow),
        ),
      ),
  )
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
    'set_read_status',
    {
      description:
        'Mark one of your saved items read or unread. Keep its note, pin, assessment and lists. Requires research access.',
      inputSchema: setReadStatus,
      annotations: { idempotentHint: true, destructiveHint: false },
    },
    (input, { signal }) =>
      run(signal, () =>
        agentWrite(db, digest, 'research', signal, (tx, agentId) =>
          updateReadStatus(tx, agentId, input),
        ),
      ),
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
