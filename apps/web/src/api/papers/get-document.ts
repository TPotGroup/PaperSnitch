import { getDocument } from '@papersnitch/contracts'

export function documentUrl(paperId: string, versionId: string) {
  return getDocument.path
    .replace(':paperId', paperId)
    .replace(':versionId', versionId)
}
