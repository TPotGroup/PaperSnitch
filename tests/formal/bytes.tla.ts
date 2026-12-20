// limitSource: scale the limit to 3 units. Reject declared excess before streaming.
let declared!: 0 | 2 | 3 | 4
let blocked = false
let forwarded = 0
let bytes = 0
export function chunk(size: 0 | 1 | 2 | 3 | 4) {
  if (blocked || declared > 3) return
  bytes += size
  if (bytes > 3) {
    blocked = true
    return
  }
  forwarded += size
}
export function bounded() {
  return (
    forwarded <= 3 &&
    (declared <= 3 || forwarded === 0) &&
    (blocked || bytes === forwarded)
  )
}
