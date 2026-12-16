import { importReceipt, paperProposal } from '../../import.ts'
import { define } from '../../shared/endpoint.ts'

export const proposePaper = define.post('/api/imports', {
  body: paperProposal,
  response: importReceipt,
})
