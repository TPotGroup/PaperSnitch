import { citationStamp } from '../../apps/web/src/citation-stamp.ts'

let before!: 0 | 1
let after!: 0 | 1 | 2
let reverse!: boolean
function stamp(n: number, swap: boolean) {
  const checks = [{ url: 'a', previous: Array(n).fill(0) }, { url: 'b' }]
  return citationStamp(
    [],
    [{ id: 'review', checks: swap ? checks.reverse() : checks }],
  )
}
export function history() {
  return (stamp(before, false) === stamp(after, reverse)) === (before === after)
}
