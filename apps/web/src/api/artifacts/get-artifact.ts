import { getArtifact } from '@papersnitch/contracts'
import { readApi } from '../../read.ts'

export function fetchArtifact(artifactId: string, signal: AbortSignal) {
  return readApi(getArtifact, { artifactId }, {}, signal)
}
