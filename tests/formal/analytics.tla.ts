// The shared choice can change before the storage event reaches a tab.
let stored: 'unset' | 'on' | 'off' = 'unset'
let displayed = false
let pending = false
let entitled = false
let violation = false
export function choose(enabled: boolean, remote: boolean) {
  stored = enabled ? 'on' : 'off'
  entitled = enabled
  pending = remote
  if (!remote) displayed = enabled
}
export function clearStorage() {
  stored = 'unset'
  entitled = false
  pending = true
}
export function synchronize() {
  if (!pending) return
  displayed = stored === 'on'
  pending = false
}
export function visit(readFailed: boolean) {
  const send = !readFailed && stored === 'on'
  if (send !== (!readFailed && entitled)) violation = true
}
export function consent() {
  return !violation && (pending || displayed === entitled)
}
