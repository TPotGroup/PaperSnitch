import {
  proposePaper,
  submissionChannel,
  type ImportReceipt,
} from '@papersnitch/contracts'
import type { ImportRequest } from '../../import.ts'

export type SubmitImport = (request: ImportRequest) => Promise<ImportReceipt>

export async function importOne(
  input: unknown,
  channel: ImportRequest['channel'],
  submit: SubmitImport,
) {
  const proposal = proposePaper.body.parse(input)
  const receipt = await submit({
    ...proposal,
    channel: submissionChannel.parse(channel),
  })
  return proposePaper.response.parse(receipt)
}
