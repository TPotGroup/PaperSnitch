import assert from 'node:assert/strict'
import test from 'node:test'
import { NotFoundError } from './src/errors/not-found.ts'
import { readImportStatus } from './src/operations/imports/get-import-status.ts'
import { importOne } from './src/operations/imports/propose-paper.ts'

const channel = 'csv'
const jobId = '11111111-1111-4111-8111-111111111111'

test('a direct import returns a validated receipt to the next operation', async () => {
  const receipt = await importOne(
    { ref: ' PMC123 ' },
    channel,
    async (command) => {
      assert.deepEqual(command, { ref: 'PMC123', channel })
      return { jobId, ref: 'PMC123', state: 'queued' }
    },
  )
  assert.deepEqual(receipt, { jobId, ref: 'PMC123', state: 'queued' })
})

test('direct callers cannot inject identity or return private receipt data', async () => {
  await assert.rejects(
    importOne({ ref: 'PMC123', actorId: 'other' }, channel, assert.fail),
    { name: 'ZodError' },
  )
  await assert.rejects(
    importOne({ ref: 'PMC123' }, channel, async () => ({
      jobId,
      ref: 'PMC123',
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
    await importOne({ ref }, channel, async (command) => {
      assert.deepEqual(command, { channel, ref: expected })
      return { jobId, ref: expected, state: 'queued' }
    })
  }
})

test('invalid references and channel cannot reach submission', async () => {
  let calls = 0
  const submit = async () => {
    calls++
    return { jobId, ref: 'PMC123', state: 'queued' }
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
    await assert.rejects(importOne({ ref }, channel, submit), {
      name: 'ZodError',
    })
  }
  await assert.rejects(importOne({ ref: 'PMC123' }, 'other', submit))
  await assert.rejects(
    importOne({ ref: 'PMC123', channel: 'web' }, channel, submit),
  )
  assert.equal(calls, 0)
})

test('public status requires the requested job', async () => {
  await assert.rejects(
    readImportStatus({ jobId }, async () => null),
    NotFoundError,
  )
  await assert.rejects(
    readImportStatus({ jobId }, async () => ({
      jobId: globalThis.crypto.randomUUID(),
      ref: 'PMC123',
      state: 'queued',
    })),
    /Wrong job/,
  )
})
