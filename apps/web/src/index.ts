import type { PaperProposal, ImportReceipt } from '@papersnitch/contracts'

export type ProposePaper = (proposal: PaperProposal) => Promise<ImportReceipt>
