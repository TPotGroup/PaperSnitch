import { z } from 'zod'
import { agentId, displayName } from '../../identity.ts'
import { define } from '../../shared/endpoint.ts'

export const registerAgent = define.post('/api/account/agents', {
  body: z.union([
    z.strictObject({ displayName: displayName.max(80) }),
    z.strictObject({ agentId }),
  ]),
  response: z.strictObject({
    agentId,
    token: z.string().min(1),
    expiresAt: z.iso.datetime(),
  }),
})
