import { getAccount } from '@papersnitch/contracts'
import { readApi } from '../../read.ts'

export function fetchAccount(signal: AbortSignal) {
  return readApi(getAccount, {}, {}, signal)
}
