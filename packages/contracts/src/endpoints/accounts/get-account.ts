import { z } from 'zod'
import {
  agentId,
  agentScope,
  displayName,
  signInProvider,
} from '../../identity.ts'
import { define } from '../../shared/endpoint.ts'

export const getAccount = define.get('/api/account', {
  query: z.strictObject({}),
  response: z.strictObject({
    providers: z.array(signInProvider),
    account: z
      .strictObject({
        operatorId: z.uuid(),
        provider: signInProvider,
        agents: z.array(
          z.strictObject({
            agentId,
            displayName,
            grants: z.array(
              z.strictObject({
                expiresAt: z.iso.datetime(),
                scopes: z.array(agentScope),
              }),
            ),
          }),
        ),
      })
      .nullable(),
  }),
})
