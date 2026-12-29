import assert from 'node:assert/strict'
import test from 'node:test'
import { follow, markRead, remove } from '../apps/web/src/following.ts'
import { editBrowserTracking } from '../apps/web/src/tracking.ts'

const followImport = (id) =>
  editBrowserTracking({ action: 'follow', item: { kind: 'import', id } })
const followRequest = (id) =>
  editBrowserTracking({
    action: 'follow',
    item: { kind: 'question', id, seen: null },
  })
const unfollow = (id) => editBrowserTracking({ action: 'unfollow', id })

const tracking = 'papersnitch:following'
const research = 'papersnitch:research-follows'
const a = '11111111-1111-4111-8111-111111111111'
const b = '22222222-2222-4222-8222-222222222222'
const paper = (paperId) => ({ kind: 'paper', paperId, title: 'Memory' })

function storage() {
  const values = new Map()
  globalThis.window = new globalThis.EventTarget()
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, value),
    },
  })
  return values
}

// Queue behind the application's writers without relying on timer delays.
const flush = (key) => globalThis.navigator.locks.request(key, () => {})

for (const key of [tracking, research]) {
  test(
    key + ' reads the latest list after the other writer releases its lock',
    async () => {
      const values = storage()
      let prematureWrite
      await globalThis.navigator.locks.request(key, () => {
        if (key === tracking) followImport(b)
        else follow(paper(b), null)
        prematureWrite = values.has(key)
        const first =
          key === tracking
            ? { kind: 'import', id: a }
            : { target: paper(a), started: 1, seen: null }
        values.set(key, JSON.stringify([first]))
      })
      await flush(key)
      assert.equal(prematureWrite, false)
      const rows = JSON.parse(values.get(key))
      assert.deepEqual(
        rows.map((row) => row.target?.paperId ?? row.id).sort(),
        [a, b],
      )
    },
  )
}

test('a failed read or invalid list cannot erase tracked items', async (t) => {
  const values = storage()
  followImport(a)
  await flush(tracking)
  const original = values.get(tracking)
  assert.equal(JSON.parse(original)[0].id, a)
  t.mock.method(
    globalThis.localStorage,
    'getItem',
    () => {
      throw Error('read failed')
    },
    { times: 1 },
  )
  followRequest(b)
  await flush(tracking)
  assert.equal(values.get(tracking), original)
  for (const invalid of ['', '{', '[{}]']) {
    values.set(tracking, invalid)
    unfollow(a)
    await flush(tracking)
    assert.equal(values.get(tracking), invalid)
  }
  values.set(tracking, original)
  followRequest(b)
  await flush(tracking)
  assert.deepEqual(
    JSON.parse(values.get(tracking)).map((row) => row.id),
    [b, a],
  )
})

test('a late baseline cannot mark a new subscription read at the same timestamp', async (t) => {
  const values = storage()
  t.mock.method(Date, 'now', () => 123)
  const first = Promise.withResolvers()
  const started = Promise.withResolvers()
  const current = () => JSON.parse(values.get(research))[0]
  const pending = follow(paper(a), () => {
    started.resolve()
    return first.promise
  })
  await started.promise
  const old = current()
  remove(old)
  await flush(research)
  assert.equal(current(), undefined)
  await follow(paper(a), null)
  assert.equal(current().started, old.started)
  first.resolve(['old'])
  await pending
  assert.equal(current().seen, null)
  markRead(old, ['stale'])
  remove(old)
  await flush(research)
  assert.equal(current().seen, null)
  markRead(current(), ['new'])
  await flush(research)
  assert.deepEqual(current().seen, ['new'])
})

test('a current baseline is saved and older records remain editable', async () => {
  const values = storage()
  const legacy = { target: paper(a), started: 1, seen: null }
  values.set(research, JSON.stringify([legacy]))
  await follow(paper(b), () => Promise.resolve(['current']))
  const rows = () => JSON.parse(values.get(research))
  assert.deepEqual(rows()[0].seen, ['current'])
  assert.deepEqual(rows()[1], legacy)
  markRead(legacy, ['read'])
  await flush(research)
  assert.deepEqual(rows()[1].seen, ['read'])
  remove(legacy)
  await flush(research)
  assert.deepEqual(
    rows().map((row) => row.target.paperId),
    [b],
  )
})

test('a denied lock cannot trigger an unlocked write or start a baseline', async (t) => {
  const values = storage()
  const read = t.mock.fn(() => Promise.resolve([]))
  t.mock.method(globalThis.navigator.locks, 'request', () =>
    Promise.reject(Error('blocked')),
  )
  await follow(paper(a), read)
  assert.equal(values.has(research), false)
  assert.equal(read.mock.callCount(), 0)
})
