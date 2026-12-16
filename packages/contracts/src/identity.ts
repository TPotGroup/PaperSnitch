import { z } from 'zod'

export const agentId = z.uuid()
export const displayName = z.string().trim().min(1)
