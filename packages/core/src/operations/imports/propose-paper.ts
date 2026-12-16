import {
  proposePaper,
  submissionChannel,
  type ImportReceipt,
} from '@papersnitch/contracts'
import type { ImportRequest } from '../../import.ts'

export type SubmitImport = (request: ImportRequest) => Promise<ImportReceipt>

export async function importOne(
  input: unknown,
  context: Pick<ImportRequest, 'actorId' | 'channel'>,
  submit: SubmitImport,
) {
  const proposal = proposePaper.body.parse(input)
  if (!context.actorId.trim()) throw new Error('Missing import owner')
  const receipt = await submit({
    ...proposal,
    actorId: context.actorId,
    channel: submissionChannel.parse(context.channel),
  })
  return proposePaper.response.parse(receipt)
}
