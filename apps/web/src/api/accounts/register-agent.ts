import { registerAgent } from '@papersnitch/contracts'

export async function createOwnedAgent(
  input: ReturnType<typeof registerAgent.body.parse>,
) {
  const response = await fetch(registerAgent.path, {
    method: registerAgent.method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(registerAgent.body.parse(input)),
  })
  if (response.status === 409) throw Error(await response.text())
  if (!response.ok)
    throw Error('Could not issue the token. Check your sign-in and try again.')
  return registerAgent.response.parse(await response.json())
}
