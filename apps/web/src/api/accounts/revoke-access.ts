import { revokeAccess } from '@papersnitch/contracts'

export async function revoke(agentId: string) {
  const response = await fetch(revokeAccess.path, {
    method: revokeAccess.method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(revokeAccess.body.parse({ agentId })),
  })
  if (!response.ok) throw Error('Account update failed')
  revokeAccess.response.parse(await response.json())
}
