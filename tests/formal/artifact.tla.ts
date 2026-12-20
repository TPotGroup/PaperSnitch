import { matchesRecord } from '../../apps/web/src/artifact-record.ts'

let actual!: 1 | 2
let manifest!: 1 | 2
let response!: 1 | 2
let digest!: 'a' | 'b'
let owner!: 'x' | 'y'
export function consistent() {
  const file = { artifactId: 'file', path: 'a', bytes: manifest, sha256: 'a' }
  const result = { ...file, content: 'é', findingId: owner, bytes: response }
  return (
    matchesRecord(file, 'x', result, actual, digest) ===
    (manifest === response &&
      response === actual &&
      digest === 'a' &&
      owner === 'x')
  )
}
