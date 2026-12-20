import { newerPmcVersion } from '../../packages/core/src/papers/preparation.ts'

let next!: 'PMC1.1' | 'PMC1.2' | 'PMC1.3' | 'PMC2.3'
let old!: 'PMC1.1' | 'PMC1.2' | 'PMC2.1' | null
let second!: boolean
export function newer() {
  const ok = newerPmcVersion(
    {
      paper: { ids: { pmcid: 'PMC1' } },
      location: { version: next },
    } as Parameters<typeof newerPmcVersion>[0],
    second ? [old, 'PMC1.2'] : [old],
  )
  return (
    ok ===
    ((next === 'PMC1.3' && (old === 'PMC1.1' || old === 'PMC1.2')) ||
      (next === 'PMC1.2' && old === 'PMC1.1' && !second))
  )
}
