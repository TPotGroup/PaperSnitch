import assert from 'node:assert/strict'
import test from 'node:test'
import { NotFoundError } from './src/errors/not-found.ts'
import { readImportStatus } from './src/operations/imports/get-import-status.ts'
import { importOne } from './src/operations/imports/propose-paper.ts'

const context = { actorId: 'owner', channel: 'csv' }
const jobId = '11111111-1111-4111-8111-111111111111'

test('a direct import returns a validated receipt to the next operation', async () => {
  const receipt = await importOne(
    { ref: ' PMC123 ' },
    context,
    async (command) => {
      assert.deepEqual(command, { ref: 'PMC123', ...context })
      return { jobId, state: 'queued' }
    },
  )
  assert.deepEqual(receipt, { jobId, state: 'queued' })
})

test('direct callers cannot inject identity or return private receipt data', async () => {
  await assert.rejects(
    importOne({ ref: 'PMC123', actorId: 'other' }, context, assert.fail),
    { name: 'ZodError' },
  )
  await assert.rejects(
    importOne({ ref: 'PMC123' }, context, async () => ({
      jobId,
      state: 'queued',
      ownerId: 'owner',
    })),
    { name: 'ZodError' },
  )
})

test('approved references reach the queue as identifiers', async () => {
  for (const [ref, expected] of [
    [' https://pmc.ncbi.nlm.nih.gov/articles/PMC123/ ', 'PMC123'],
    ['pmc123', 'PMC123'],
    ['https://doi.org/10.1234/AB.C', '10.1234/ab.c'],
    ['10.1234/AB.C', '10.1234/ab.c'],
  ]) {
    await importOne({ ref }, context, async (command) => {
      assert.deepEqual(command, { ...context, ref: expected })
      return { jobId, state: 'queued' }
    })
  }
})

test('invalid references and context cannot reach submission', async () => {
  let calls = 0
  const submit = async () => {
    calls++
    return { jobId, state: 'queued' }
  }
  for (const ref of [
    'PMC',
    'PMC0',
    'PMC123/',
    '10.123/x',
    '10.1234/../x',
    '10.1234/a b',
    'https://doi.org@other.org/10.1234/x',
    'https://doi.org/10.1234/a?b',
    'https://pmc.ncbi.nlm.nih.gov/articles/PMC123/#x',
    'file:///PMC123',
  ]) {
    await assert.rejects(importOne({ ref }, context, submit), {
      name: 'ZodError',
    })
  }
  for (const invalid of [
    { ...context, actorId: ' ' },
    { ...context, channel: 'other' },
  ])
    await assert.rejects(importOne({ ref: 'PMC123' }, invalid, submit))
  await assert.rejects(
    importOne({ ref: 'PMC123', channel: 'web' }, context, submit),
  )
  assert.equal(calls, 0)
})

test('two owners can submit the same paper and only read their own receipt', async () => {
  const jobs = new Map()
  const submit = async ({ actorId }) => {
    const receipt = { jobId: globalThis.crypto.randomUUID(), state: 'queued' }
    jobs.set(receipt.jobId, { ownerId: actorId, receipt })
    return receipt
  }
  const read = async ({ jobId }) => jobs.get(jobId) ?? null
  for (const actorId of ['first', 'second']) {
    const receipt = await importOne(
      { ref: 'PMC123' },
      { ...context, actorId },
      submit,
    )
    const input = { jobId: receipt.jobId }
    assert.deepEqual(await readImportStatus(input, actorId, read), receipt)
    await assert.rejects(
      readImportStatus(input, actorId === 'first' ? 'second' : 'first', read),
      NotFoundError,
    )
  }
  assert.equal(jobs.size, 2)
})
