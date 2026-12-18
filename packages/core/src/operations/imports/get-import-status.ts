import { getImportStatus, type ImportReceipt } from '@papersnitch/contracts'
import { NotFoundError } from '../../errors/not-found.ts'

export type ReadImport = (
  input: ReturnType<typeof getImportStatus.params.parse>,
) => Promise<ImportReceipt | null>

export async function readImportStatus(input: unknown, read: ReadImport) {
  const params = getImportStatus.params.parse(input)
  const result = await read(params)
  if (!result) throw new NotFoundError()
  const receipt = getImportStatus.response.parse(result)
  if (receipt.jobId !== params.jobId) throw new Error('Wrong job')
  return receipt
}
