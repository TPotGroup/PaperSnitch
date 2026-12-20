// saved-searches.ts: one search, two claims, two pages [A] and [A,B].
// A transaction failure rolls back the whole page, leaving state unchanged.
let enabled = true
let token = 0
let issued = 0
let due = true
let cursor = 0
let jobsA = 0
let jobsB = 0
let bad = false
export function toggle() {
  enabled = !enabled
  if (!enabled) token = 0
  due = enabled
}
export function timer() {
  if (enabled) due = true
}
export function claim() {
  if (!enabled || !due || issued === 2) return
  issued++
  token = issued
  due = false
}
export function complete(id: 1 | 2, retry: boolean) {
  if (token !== id) return
  if (id !== issued || !enabled) bad = true
  token = 0
  due = false
  if (retry) return
  if (jobsA === 0) jobsA++
  if (cursor === 1 && jobsB === 0) jobsB++
  cursor = cursor === 0 ? 1 : 0
}
export function durable() {
  return (
    !bad &&
    jobsA <= 1 &&
    jobsB <= 1 &&
    (cursor === 0 || jobsA === 1) &&
    (jobsB === 0 || jobsA === 1) &&
    (enabled || token === 0)
  )
}
