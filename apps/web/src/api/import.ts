import { proposePaper, type PaperProposal } from '@papersnitch/contracts/import'

export async function submitPaper(input: PaperProposal, send = fetch) {
  const request = proposePaper.request.parse(input)
  const response = await send(proposePaper.path, {
    method: proposePaper.method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  })
  if (!response.ok)
    throw new Error(`Paper submission failed (${String(response.status)})`)
  return proposePaper.response.parse(await response.json())
}
