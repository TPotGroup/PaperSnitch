// claim-import, hold-import, publish-import. One job, unique attempts.
// Atomic row lock. Time advances to next eligibility or lease expiry.
let attempt = 0
let leased = false
let due = true
let terminal = false
let invalid = false
let held = false
export function claim() {
  if (terminal || leased || !due) return
  if (attempt >= 3) {
    terminal = true
    held = true
    return
  }
  attempt++
  leased = true
}
export function tick() {
  if (terminal) return
  leased = false
  due = true
}
export function finish(token: 1 | 2 | 3, retry: boolean) {
  if (token !== attempt || terminal || !leased) return
  if (token < attempt || !due) invalid = true
  leased = false
  if (!retry) {
    terminal = true
    return
  }
  if (token >= 3) {
    held = true
    terminal = true
    return
  }
  due = false
}
export function bounds() {
  return (
    attempt <= 3 &&
    (!leased || (!terminal && due && attempt > 0)) &&
    (!held || attempt === 3) &&
    !invalid
  )
}
