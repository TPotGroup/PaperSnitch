import type {
  PaperProposal,
  SubmissionChannel,
} from '@papersnitch/contracts/import'

export type ImportRequest = PaperProposal & {
  actorId: string
  channel: SubmissionChannel
}
