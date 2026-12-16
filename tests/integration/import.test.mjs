import { test } from 'node:test'
import assert from 'node:assert/strict'
import { submitPaper } from '../../apps/web/src/api/import.ts'
import { handleProposal } from '../../apps/api/src/http/import.ts'
const jobId = '11111111-1111-4111-8111-111111111111'
test('web and API share a strict proposal and receipt', async () => {
  const receipt = { jobId, state: 'queued' }
  const send = async (path, options) => {
    assert.equal(path, '/api/imports')
    assert.equal(options.method, 'POST')
    const body = JSON.parse(options.body)
    assert.deepEqual(body, { ref: 'PMC123' })
    return globalThis.Response.json(
      await handleProposal(body, 'owner', async (command) => {
        assert.deepEqual(command, {
          ref: 'PMC123',
          actorId: 'owner',
          channel: 'web',
        })
        return receipt
      }),
    )
  }
  assert.deepEqual(await submitPaper({ ref: ' PMC123 ' }, send), receipt)
})
test('both boundaries reject invalid input before side effects', async () => {
  for (const bad of [
    { ref: ' ' },
    { ref: 'PMC123', actorId: 'someone' },
    { ref: 'PMC123', channel: 'mcp' },
  ]) {
    await assert.rejects(submitPaper(bad, assert.fail), { name: 'ZodError' })
    await assert.rejects(handleProposal(bad, 'owner', assert.fail), {
      name: 'ZodError',
    })
  }
})
test('both boundaries reject incomplete or private output', async () => {
  for (const bad of [
    { jobId, state: 'published' },
    { jobId, state: 'queued', ownerId: 'owner' },
  ]) {
    await assert.rejects(
      submitPaper({ ref: 'PMC123' }, async () => globalThis.Response.json(bad)),
      { name: 'ZodError' },
    )
    await assert.rejects(
      handleProposal({ ref: 'PMC123' }, 'owner', async () => bad),
      { name: 'ZodError' },
    )
  }
})
