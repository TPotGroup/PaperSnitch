import { proposePaper, type ImportReceipt } from '@papersnitch/contracts/import'
import type { ImportRequest } from '@papersnitch/core/import'

export type SubmitImport = (request: ImportRequest) => Promise<ImportReceipt>

export async function handleProposal(
  body: unknown,
  actorId: string,
  submit: SubmitImport,
) {
  const proposal = proposePaper.request.parse(body)
  const receipt = await submit({ ...proposal, actorId, channel: 'web' })
  return proposePaper.response.parse(receipt)
}
