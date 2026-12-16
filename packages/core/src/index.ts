import type { PaperProposal } from '@papersnitch/contracts'

// Only the server can supply the actor and submission channel.
export type ImportRequest = PaperProposal & {
  actorId: string
  channel: 'web' | 'mcp' | 'csv' | 'schedule'
}
