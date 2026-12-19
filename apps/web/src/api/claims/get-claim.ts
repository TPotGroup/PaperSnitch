import { getClaim } from '@papersnitch/contracts'
import { readApi } from '../../read.ts'

export function fetchClaim(claimId: string, signal: AbortSignal) {
  return readApi(getClaim, { claimId }, {}, signal)
}
