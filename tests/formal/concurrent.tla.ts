// stored-list.ts: two tabs add distinct entries to the same list.
// 0 waiting, 1 reading under the exclusive lock, 2 committed.
let a = 0
let b = 0
let hasA = false
let hasB = false
let aSawB = false
let bSawA = false

export function readA() {
  if (a !== 0 || b === 1) return
  aSawB = hasB
  a = 1
}
export function readB() {
  if (b !== 0 || a === 1) return
  bSawA = hasA
  b = 1
}
export function saveA() {
  if (a !== 1) return
  hasA = true
  hasB = aSawB
  a = 2
}
export function saveB() {
  if (b !== 1) return
  hasB = true
  hasA = bSawA
  b = 2
}
export function bothSaved() {
  return a !== 2 || b !== 2 || (hasA && hasB)
}
