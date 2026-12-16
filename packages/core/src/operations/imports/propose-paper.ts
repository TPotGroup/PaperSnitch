import { proposePaper, type ImportReceipt } from '@papersnitch/contracts'
import type { ImportRequest } from '../../import.ts'

export type SubmitImport = (request: ImportRequest) => Promise<ImportReceipt>

export async function importOne(
  input: unknown,
  context: Pick<ImportRequest, 'actorId' | 'channel'>,
  submit: SubmitImport,
) {
  const proposal = proposePaper.body.parse(input)
  const receipt = await submit({
    ...proposal,
    actorId: context.actorId,
    channel: context.channel,
  })
  return proposePaper.response.parse(receipt)
}
