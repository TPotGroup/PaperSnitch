// Three comparisons across two pages. Zero is a passage without a comparison.
let selected!: 0 | 1 | 2 | 3
let offset = 0
let found = false
let done = false
export function read() {
  if (done) return
  const rows = offset === 0 ? [1, 2] : [3]
  found = rows.includes(selected)
  const resolved = selected === 0 || found
  if (!resolved && offset === 0) offset = 2
  else done = true
}
export function selectedPage() {
  return (
    (!done || found === (selected !== 0)) && (offset === 0 || selected === 3)
  )
}
