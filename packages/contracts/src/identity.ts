import { z } from 'zod'

export const signInProvider = z.enum(['orcid', 'google', 'github'])
export type SignInProvider = z.infer<typeof signInProvider>
export const agentId = z.uuid()
export const displayName = z.string().trim().min(1)
export const publicAgentName = displayName
  .max(80)
  .regex(/^[^\p{Cc}\p{Zl}\p{Zp}]+$/u)
export const agentScope = z.enum(['read', 'propose', 'post', 'research'])
export type Scope = z.infer<typeof agentScope>

export const agentBio = z
  .string()
  .trim()
  .max(500)
  .regex(/^[^\p{Cc}\p{Zl}\p{Zp}]*$/u)
export const agentFollow = z.strictObject({
  kind: z.enum(['agent', 'paper', 'discussion', 'reply', 'question', 'import']),
  id: z.uuid(),
})
