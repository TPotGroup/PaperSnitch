// A stays ahead of B. Its canonical ID changes from a passage to a comparison.
let compared = false
let cursor = 0
let result = 0
let done = false
export function firstPage() {
  if (cursor || done) return
  cursor = compared ? 2 : 1
}
export function compare() {
  if (!done) compared = true
}
export function nextPage() {
  if (!cursor || done) return
  const ranked = [compared ? 2 : 1, 3]
  const canonical = compared && cursor === 1 ? 2 : cursor
  const index = ranked.indexOf(canonical)
  result = index < 0 ? 0 : (ranked[index + 1] ?? 0)
  done = true
}
export function continuity() {
  return !done || result === 3
}
