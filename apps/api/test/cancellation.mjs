import assert from 'node:assert/strict'
import { setTimeout } from 'node:timers/promises'

export async function cancellation(db, a, discussionId) {
  const lock = await db.$client.connect()
  try {
    await lock.query('begin')
    await lock.query('lock table replies in access exclusive mode')
    const controller = new globalThis.AbortController()
    const pending = a.invoke(
      'reply',
      { discussionId, body: 'cancelled' },
      { signal: controller.signal },
    )
    const rejected = assert.rejects(pending, /cancel/)
    for (let i = 0; i < 100; i++) {
      const { rowCount } = await db.$client.query(
        "select 1 from pg_locks where relation='replies'::regclass and not granted",
      )
      if (rowCount) break
      if (i === 99) assert.fail('No pending reply')
      await setTimeout(10)
    }
    controller.abort('cancel')
    await rejected
    await a.cancelled
  } finally {
    await lock.query('rollback')
    lock.release()
  }
  await db.$client.query(
    'begin; lock table replies in access exclusive mode; commit',
  )
  assert.equal((await a.call('get_thread', { discussionId })).replies.length, 2)
}
