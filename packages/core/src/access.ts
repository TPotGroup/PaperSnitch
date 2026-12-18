import { createHash } from 'node:crypto'
import type { Scope } from '@papersnitch/contracts'

export function credentialDigest(token: string) {
  return createHash('sha256').update(token).digest('hex')
}
export class AccessDenied extends Error {}

export function authorize(
  agent: { agentId: string; scopes: string[] } | undefined,
  scope: Scope,
) {
  if (!agent?.scopes.includes(scope)) throw new AccessDenied()
  return agent.agentId
}
