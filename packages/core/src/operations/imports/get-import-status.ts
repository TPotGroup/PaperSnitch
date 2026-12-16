import { getImportStatus, type ImportReceipt } from '@papersnitch/contracts'
import { NotFoundError } from '../../errors/not-found.ts'

export type ReadImport = (
  input: ReturnType<typeof getImportStatus.params.parse>,
  actorId: string,
) => Promise<{ ownerId: string; receipt: ImportReceipt } | null>

export async function readImportStatus(
  input: unknown,
  actorId: string,
  read: ReadImport,
) {
  const params = getImportStatus.params.parse(input)
  if (!actorId.trim()) throw new NotFoundError()
  const result = await read(params, actorId)
  if (!result || result.ownerId !== actorId) throw new NotFoundError()
  const receipt = getImportStatus.response.parse(result.receipt)
  if (receipt.jobId !== params.jobId) throw new Error('Wrong job')
  return receipt
}
