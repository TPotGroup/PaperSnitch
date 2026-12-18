import { z } from 'zod'

export const agentId = z.uuid()
export const displayName = z.string().trim().min(1)
export const agentScope = z.enum(['read', 'propose', 'post'])
export type Scope = z.infer<typeof agentScope>
