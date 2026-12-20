// following.ts: two follows of one target, with distinct UUIDs represented by 1 and 2.
let current = 0
let pendingId = 0
let removed = false
let sameTime = false
let seen = 0

export function followFirst() {
  if (current !== 0 || removed) return
  current = 1
  pendingId = current
}
export function remove() {
  if (current !== 1) return
  current = 0
  removed = true
  seen = 0
}
export function refollow(equalTimestamp: boolean) {
  if (!removed || current !== 0) return
  current = 2
  sameTime = equalTimestamp
}
export function readFirstReturns() {
  if (pendingId === 0) return
  if (current === pendingId && (!removed || sameTime) && seen === 0) seen = 1
  pendingId = 0
}
export function markCurrentRead() {
  if (current !== 2) return
  seen = 2
}
export function ignoreOldResponse() {
  return current !== 2 || seen !== 1
}
