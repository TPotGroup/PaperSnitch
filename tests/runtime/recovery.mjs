import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readdir, writeFile } from 'node:fs/promises'
import { env, execPath } from 'node:process'
import { URL } from 'node:url'
import { preparePaper } from '../../apps/worker/src/prepare-paper.ts'
import { originalKey, originalStore } from '../../apps/worker/src/storage.ts'
import {
  claimImport,
  createDatabase,
  publishImport,
  submitImport,
} from '../../packages/db/public.ts'
import { bytes, providerFetch } from '../fixtures/providers.mjs'

const connection = new URL(env.DATABASE_URL)
assert.equal(connection.hostname, 'db')
assert.equal(connection.pathname, '/papersnitch_test')
assert.equal(env.AWS_ENDPOINT_URL_S3, 'http://storage:9000')
assert.equal(env.S3_BUCKET, 'papersnitch-test')

const originals = (...args) =>
  execFileSync(execPath, ['apps/worker/scripts/originals.mjs', ...args], {
    stdio: 'inherit',
  })
originals('init')
const db = createDatabase()
const store = originalStore()
try {
  const original = globalThis.fetch
  globalThis.fetch = providerFetch({ pdf: new globalThis.Response(bytes) })
  const result = await preparePaper('PMC123')
  globalThis.fetch = original
  const key = originalKey(result.document.sha256)
  await store.put(key, result.document.sha256, result.document.bytes)
  await submitImport(db)({ channel: 'web', ref: 'PMC123' })
  const job = await claimImport(db)
  await publishImport(db, job, result, key)
  originals('backup', '/tmp/recovery')
  originals('verify', '/tmp/recovery')
} finally {
  store.close()
  await db.$client.end()
}

connection.pathname = '/recovered'
env.DATABASE_URL = connection.href
env.S3_BUCKET = 'papersnitch-recovered'
originals('init')
const [document] = await readdir('/tmp/recovery/originals')
await writeFile('/tmp/recovery/originals/' + document, bytes.slice(1))
assert.throws(
  () =>
    execFileSync(
      execPath,
      ['apps/worker/scripts/originals.mjs', 'restore', '/tmp/recovery'],
      { stdio: 'pipe' },
    ),
  /Document backup is damaged/,
)
await writeFile('/tmp/recovery/originals/' + document, bytes)
originals('restore', '/tmp/recovery')
const restored = createDatabase()
try {
  const { rows } = await restored.$client.query(
    'select state,body from import_jobs join paper_versions using(paper_id) join pages on pages.version_id=paper_versions.id where page_no=1',
  )
  assert.deepEqual(rows, [{ state: 'published', body: 'Introduction' }])
  assert.throws(
    () =>
      execFileSync(
        execPath,
        ['apps/worker/scripts/originals.mjs', 'restore', '/tmp/recovery'],
        { stdio: 'pipe' },
      ),
    /empty database and bucket/,
  )
} finally {
  await restored.$client.end()
}
