import assert from 'node:assert/strict'
import test from 'node:test'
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
