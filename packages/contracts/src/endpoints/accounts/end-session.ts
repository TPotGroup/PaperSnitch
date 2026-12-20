import { z } from 'zod'
import { define } from '../../shared/endpoint.ts'

export const endSession = define.post('/api/account/logout', {
  body: z.strictObject({}),
  response: z.strictObject({ signedOut: z.literal(true) }),
})
