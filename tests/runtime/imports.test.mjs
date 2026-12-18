import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { once } from 'node:events'
import { env, execPath } from 'node:process'
import test from 'node:test'
import { setTimeout } from 'node:timers/promises'
import { createApi } from '../../apps/api/src/api.ts'
import { originalStore } from '../../apps/worker/src/storage.ts'
import { createDatabase } from '../../packages/db/public.ts'
import { bytes } from '../fixtures/providers.mjs'
import { bucket } from './bucket.mjs'

test('publish one paper and original from two jobs', async (t) => {
  assert.ok(
    env.DATABASE_URL?.startsWith(
      'postgresql://ps_test@localhost:5432/ps_imports_test?host=/tmp/ps-db.',
    ),
  )
  const db = createDatabase()
  t.after(() => db.$client.end())
  const storage = await bucket(t)
  const app = createApi(db).listen({ hostname: '127.0.0.1', port: 0 })
  t.after(() => app.stop(true))
  const url = 'http://127.0.0.1:' + app.server.port + '/api/imports'
  const read = async (path = '') => {
    const response = await globalThis.fetch(url + path)
    assert.equal(response.status, 200)
    return response.json()
  }
  const jobs = await Promise.all(
    ['https://pmc.ncbi.nlm.nih.gov/articles/PMC123/', '10.1234/STUDY'].map(
      async (ref) => {
        const response = await globalThis.fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ref }),
        })
        assert.equal(response.status, 200)
        return response.json()
      },
    ),
  )
  assert.notEqual(jobs[0].jobId, jobs[1].jobId)
  const first = await read('?limit=1&state=queued')
  const last = await read('?limit=1&state=queued&cursor=' + first.nextCursor)
  assert.equal(last.nextCursor, undefined)
  assert.deepEqual(
    [...first.imports, ...last.imports].sort((a, b) =>
      a.ref.localeCompare(b.ref),
    ),
    [
      { jobId: jobs[1].jobId, ref: '10.1234/study', state: 'queued' },
      { jobId: jobs[0].jobId, ref: 'PMC123', state: 'queued' },
    ],
  )
  assert.equal(
    (await globalThis.fetch(url + '/' + globalThis.crypto.randomUUID())).status,
    404,
  )
  const workers = jobs.map(() =>
    spawn(
      execPath,
      ['--preload', './tests/runtime/providers.mjs', 'apps/worker/src/main.ts'],
      { env: { ...env, ...storage.env }, stdio: 'inherit' },
    ),
  )
  t.after(async () => {
    await Promise.all(
      workers.map(async (worker) => {
        if (worker.exitCode !== null || worker.signalCode) return
        const done = once(worker, 'exit')
        worker.kill()
        await done
      }),
    )
  })
  const rows = async (query) => (await db.$client.query(query)).rows
  const states = () => Promise.all(jobs.map((j) => read('/' + j.jobId)))
  for (let i = 0; i < 150; i++) {
    if ((await states()).every((job) => job.state !== 'queued')) break
    await setTimeout(50)
  }
  const results = await states()
  assert.deepEqual(results.map((j) => j.state).sort(), [
    'existing',
    'published',
  ])
  assert.equal(results[0].paperId, results[1].paperId)
  assert.deepEqual(await read('?state=queued'), { imports: [] })
  assert.equal(storage.files.size, 1)
  const hash = createHash('sha256').update(bytes).digest('hex')
  const original = '/test/originals/' + hash + '.pdf'
  assert.deepEqual(storage.files.get(original), bytes)
  const expired = '/test/originals/' + 'b'.repeat(64) + '.pdf'
  const recent = '/test/originals/' + 'c'.repeat(64) + '.pdf'
  storage.files.set(expired, bytes)
  storage.files.set(recent, bytes)
  storage.dates.set(expired, new Date(0))
  storage.dates.set(original, new Date(0))
  Object.assign(env, storage.env)
  const store = originalStore()
  t.after(() => store.close())
  await store.clean(db)
  assert.deepEqual([...storage.files.keys()], [original, recent])
  assert.equal((await rows('select id from papers')).length, 1)
  assert.deepEqual(
    await rows(
      "select sha256,evidence->'paper'->'provenance'->'title'->>'source' as title from paper_versions",
    ),
    [{ sha256: hash, title: 'crossref' }],
  )
  assert.equal((await rows('select page_no from pages')).length, 3)
  assert.equal(
    (
      await rows(
        'select source from citations where citing_version is not null',
      )
    ).length,
    8,
  )
  assert.deepEqual(
    await rows('select target_id from resolved_terms order by target_id'),
    [{ target_id: 'machine-learning' }, { target_id: null }],
  )
}, 15000)
