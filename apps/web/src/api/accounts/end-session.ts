import { endSession } from '@papersnitch/contracts'

export async function signOut() {
  const response = await fetch(endSession.path, {
    method: endSession.method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(endSession.body.parse({})),
  })
  if (!response.ok) throw Error('Account update failed')
  endSession.response.parse(await response.json())
}
