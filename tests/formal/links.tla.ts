import { browserLinks } from '../../apps/api/src/mcp/browser-links.ts'

let reply!: boolean
let finding!: boolean
let id!: 'a' | 'b'
export function destination() {
  const links = browserLinks('https://example.org')
  const m = links.message({
    paperId: id,
    discussionId: 'd',
    replyId: reply ? 'r' : undefined,
  })
  const f = links.finding({
    claimId: id,
    ...(finding ? { findingId: 'f' } : {}),
  })
  return (
    m.uri ===
      'https://example.org/papers/' +
        id +
        '?discussion=d' +
        (reply ? '&reply=r#r' : '#research') &&
    f.uri === 'https://example.org/claims/' + id + (finding ? '#f' : '') &&
    links.request({ requestId: id }).uri ===
      'https://example.org/requests?request=' + id
  )
}
