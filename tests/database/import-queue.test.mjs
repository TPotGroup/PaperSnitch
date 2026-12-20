import assert from 'node:assert/strict'
import test from 'node:test'
import {
  claimImport,
  createDatabase,
  retryImport,
  selectImportStatus,
  submitImport,
} from '../../packages/db/public.ts'

test('one worker claims each job and stale attempts cannot release a new lease', async (t) => {
  const db = createDatabase()
  t.after(() => db.$client.end())
  const [firstSubmission, secondSubmission] = await Promise.all(
    ['web', 'mcp'].map((channel) =>
      submitImport(db)({ channel, ref: 'PMC123' }),
    ),
  )
  const { jobId } = firstSubmission
  assert.deepEqual(firstSubmission, secondSubmission)
  try {
    const concurrent = await Promise.all([claimImport(db), claimImport(db)])
    const claims = concurrent.filter(Boolean)
    assert.equal(claims.length, 1)
    const [first] = claims
    assert.equal(first.id, jobId)
    const expire = () =>
      db.$client.query(
        "update import_jobs set lease_until=now()-interval '1 second' where id=$1",
        [jobId],
      )
    await expire()
    const second = await claimImport(db)
    assert.equal(second.attempts, 2)
    await retryImport(db, first)
    const read = async () => selectImportStatus(db)({ jobId })
    assert.deepEqual(await read(), { jobId, ref: 'PMC123', state: 'queued' })
    await retryImport(db, second)
    assert.equal((await read()).state, 'retry')
    assert.deepEqual(
      await submitImport(db)({ channel: 'web', ref: 'PMC123' }),
      await read(),
    )
    assert.equal(await claimImport(db), undefined)
    await db.$client.query(
      'update import_jobs set next_run=now() where id=$1',
      [jobId],
    )
    assert.equal((await claimImport(db)).attempts, 3)
    await expire()
    assert.equal(await claimImport(db), undefined)
    assert.equal((await read()).state, 'held')
  } finally {
    await db.$client.query('delete from import_jobs where id=$1', [jobId])
  }
})
