import { createRequest } from '@papersnitch/contracts'

export async function sendRequest(
  input: ReturnType<typeof createRequest.body.parse>,
) {
  const response = await fetch(createRequest.path, {
    method: createRequest.method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(createRequest.body.parse(input)),
  })
  if (!response.ok)
    throw Error('Request failed (' + String(response.status) + ')')
  return createRequest.response.parse(await response.json())
}
