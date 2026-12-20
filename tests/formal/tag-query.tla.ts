import {
  decodeTags,
  encodeTagIds,
} from '../../packages/contracts/src/shared/tag-query.ts'

let id!: 'a,b' | '123' | 'true' | '[1]' | '["old"]' | 'memory'
let pair!: boolean
export function roundTrip() {
  const ids = pair ? [id, 'other'] : [id]
  const value = decodeTags(encodeTagIds(ids))
  const decoded = typeof value === 'string' ? value.split(',') : value
  return JSON.stringify(ids) === JSON.stringify(decoded)
}
