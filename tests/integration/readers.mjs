import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createApi } from '../../apps/api/src/api.ts'

export function testReader(name, read) {
  return createApi({
    authenticate: async () => ({ id: 'owner', kind: 'operator' }),
    [name]: read,
  })
}

export function checkPrivateOutput(name, path, value) {
  test(path + ' rejects a private response field', async () => {
    const app = testReader(name, async () => ({
      ...value,
      ownerId: 'private-value',
    }))
    const response = await app.handle(
      new globalThis.Request('http://localhost' + path),
    )
    assert.equal(response.status, 500)
    assert.doesNotMatch(await response.text(), /private-value/)
  })
}
