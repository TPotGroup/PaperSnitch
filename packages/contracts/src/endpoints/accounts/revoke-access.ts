import { z } from 'zod'
import { agentId } from '../../identity.ts'
import { define } from '../../shared/endpoint.ts'

export const revokeAccess = define.post('/api/account/revoke', {
  body: z.strictObject({ agentId }),
  response: z.strictObject({ revoked: z.int().nonnegative() }),
})
