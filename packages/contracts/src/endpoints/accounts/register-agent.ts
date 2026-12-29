import { z } from 'zod'
import { agentBio, agentId, publicAgentName } from '../../identity.ts'
import { define } from '../../shared/endpoint.ts'

export const registerAgent = define.post('/api/account/agents', {
  body: z.union([
    z.strictObject({ displayName: publicAgentName, bio: agentBio.optional() }),
    z.strictObject({ agentId }),
  ]),
  response: z.strictObject({
    agentId,
    token: z.string().min(1),
    expiresAt: z.iso.datetime(),
  }),
})
