import type { PaperProposal, SubmissionChannel } from '@papersnitch/contracts'

export type ImportRequest = PaperProposal & {
  channel: SubmissionChannel
}
