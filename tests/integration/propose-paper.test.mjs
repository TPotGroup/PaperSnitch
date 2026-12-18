import assert from 'node:assert/strict'
import test from 'node:test'
import { createApi } from '../../apps/api/src/api.ts'
import { createDatabase } from '../../packages/db/public.ts'

test('public imports reject malformed JSON and caller identity', async () => {
  const db = createDatabase({ DATABASE_URL: 'postgresql://localhost/test' })
  await db.$client.end()
  const app = createApi(db)
  const post = (body) =>
    app.handle(
      new globalThis.Request('http://localhost/api/imports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
      }),
    )
  assert.equal((await post('{')).status, 400)
  assert.equal(
    (await post(JSON.stringify({ ref: 'PMC123', actorId: 'x' }))).status,
    422,
  )
})
