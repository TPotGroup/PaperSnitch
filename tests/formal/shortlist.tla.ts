// One saved passage and one new passage. A failed restore must not write.
let original = true
let added = false
let readFailed = false
let phase = 0
export function restore(failure: boolean) {
  if (phase !== 0) return
  readFailed = failure
  phase = failure ? 2 : 1
}
export function save(writeFails: boolean) {
  if (phase !== 1) return
  phase = 2
  if (writeFails) return
  original = !readFailed
  added = true
}
export function preserve() {
  return original && !(readFailed && added)
}
