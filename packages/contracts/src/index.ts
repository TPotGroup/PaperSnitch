export type PaperProposal = { ref: string }

export type ImportReceipt = { jobId: string } & (
  | { state: 'queued' | 'retry' | 'held' | 'rejected'; reason?: string }
  | { state: 'published' | 'existing'; paperId: string }
)
