import type { PaperProposal, SubmissionChannel } from '@papersnitch/contracts'

export type ImportRequest = PaperProposal & {
  actorId: string
  channel: SubmissionChannel
}
