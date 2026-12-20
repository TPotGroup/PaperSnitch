import { z } from 'zod'
import { artifact, artifactId, findingId } from '../../claim.ts'
import { define } from '../../shared/endpoint.ts'

export const getArtifact = define.get('/api/artifacts/:artifactId', {
  params: z.strictObject({ artifactId }),
  query: z.strictObject({}),
  response: artifact.extend({ findingId, content: z.string() }),
})
