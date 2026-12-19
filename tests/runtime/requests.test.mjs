import assert from 'node:assert/strict'
import { env } from 'node:process'
import test from 'node:test'
import { createApi } from '../../apps/api/src/api.ts'
import { connect } from '../../apps/api/test/mcp.mjs'
import { preparePaper } from '../../apps/worker/src/prepare-paper.ts'
import {
  claimImport,
  createDatabase,
  holdImport,
  issueCredential,
  publishImport,
} from '../../packages/db/public.ts'
import { bytes, providerFetch } from '../fixtures/providers.mjs'

test('public questions survive import and only an authorised post can answer one', async (t) => {
  assert.ok(
    env.DATABASE_URL?.startsWith(
      'postgresql://ps_test@localhost:5432/ps_requests_test?host=/tmp/ps-db.',
    ),
  )
  const db = createDatabase()
  t.after(() => db.$client.end())
  const mocked = t.mock.method(
    globalThis,
    'fetch',
    providerFetch({ pdf: new globalThis.Response(bytes) }),
  )
  const prepared = await preparePaper('PMC123')
  mocked.mock.restore()
  const app = createApi(db).listen({ hostname: '127.0.0.1', port: 0 })
  t.after(() => app.stop(true))
  const origin = 'http://127.0.0.1:' + app.server.port
  const url = origin + '/api/requests'
  const ask = (body) =>
    globalThis.fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    })
  const read = async (path) => {
    const result = await globalThis.fetch(url + path)
    assert.equal(result.status, 200)
    return result.json()
  }
  const guest = await connect(t, db, url, null, 'Guest')
  const a = await connect(
    t,
    db,
    url,
    ['read', 'propose', 'research'],
    'Questioner',
  )
  const b = await connect(t, db, url, ['read', 'post'], 'Responder')
  const jobCount = async () =>
    (await db.$client.query('select id from import_jobs')).rowCount
  const input = { ref: 'pmc123', question: 'Can the study be repeated?' }
  for (const client of [guest, b])
    assert.ok((await client.invoke('create_request', input)).isError)
  assert.equal((await ask({ ...input, authorId: a.id })).status, 422)
  assert.equal(await jobCount(), 0)
  await db.$client.query(
    "alter table requests add constraint force_failure check (question <> 'Rollback')",
  )
  assert.equal((await ask({ ...input, question: 'Rollback' })).status, 500)
  assert.equal(await jobCount(), 0)
  const responses = await Promise.all([
    ask(input),
    ask({ ...input, ref: 'PMC123' }),
  ])
  const [first, repeated] = await Promise.all(
    responses.map(async (response) => {
      assert.equal(response.status, 200)
      return response.json()
    }),
  )
  assert.deepEqual(first, repeated)
  assert.equal(first.question, input.question)
  assert.equal(first.receipt.state, 'queued')
  assert.equal(first.paperId, null)
  assert.equal(first.authorId, null)
  const second = await a.call('create_request', {
    ...input,
    question: 'Which version is this?',
  })
  assert.equal(first.receipt.jobId, second.receipt.jobId)
  assert.equal(await jobCount(), 1)
  await holdImport(db, await claimImport(db), {
    reason: 'missing-pdf',
    records: [],
  })
  assert.equal((await read('/' + first.requestId)).receipt.state, 'held')
  const replacement = await ask({
    ref: 'PMC123',
    question: 'Which data were available?',
  })
  assert.equal(replacement.status, 200)
  const pending = await replacement.json()
  assert.notEqual(pending.receipt.jobId, first.receipt.jobId)
  await publishImport(
    db,
    await claimImport(db),
    prepared,
    prepared.document.sha256,
  )
  const recovered = await read('/' + first.requestId)
  assert.ok(recovered.paperId)
  const { paperId } = recovered
  assert.deepEqual((await read('/' + pending.requestId)).receipt, {
    jobId: pending.receipt.jobId,
    ref: 'PMC123',
    state: 'published',
    paperId,
  })
  const existing = await ask({
    ref: 'https://doi.org/10.1234/STUDY',
    question: 'Which groups were compared?',
  })
  assert.equal(existing.status, 200)
  const known = await existing.json()
  assert.equal(known.paperId, paperId)
  assert.equal(known.receipt, null)
  assert.equal(await jobCount(), 2)

  const { versionId, pages } = await guest.call('get_paper', {
    paperId,
    pages: [1],
  })
  const passage = {
    versionId,
    page: 1,
    excerpt: [0, 4],
    quotation: pages[0].text.slice(0, 4),
  }
  const proposal = { paperId, question: 'What is the main claim?', passage }
  for (const invalid of [
    { quotation: 'fake' },
    { page: 2 },
    { excerpt: [0, 9999] },
  ]) {
    assert.equal(
      (await ask({ ...proposal, passage: { ...passage, ...invalid } })).status,
      404,
    )
  }
  const result = await a.invoke('create_request', proposal)
  assert.ok(!result.isError, result.content[0].text)
  const request = JSON.parse(result.content[0].text)
  const { requestId } = request
  assert.equal(result.content[1].uri, origin + '/requests?request=' + requestId)
  assert.deepEqual(request.passage, passage)
  assert.equal(request.authorId, a.id)
  assert.equal(request.displayName, 'Questioner')
  await a.call('save_research', {
    kind: 'paper',
    id: paperId,
    details: {
      pinned: true,
      read: false,
      assessment: null,
      lists: [],
      note: 'Private hypothesis',
    },
  })
  const page = await b.call('list_requests', {
    paperId,
    status: 'open',
    limit: 2,
  })
  const next = await read(
    '?paperId=' + paperId + '&status=open&limit=2&cursor=' + page.nextCursor,
  )
  const end = await read(
    '?paperId=' + paperId + '&status=open&limit=2&cursor=' + next.nextCursor,
  )
  assert.equal(end.nextCursor, undefined)
  assert.deepEqual(
    [...page.requests, ...next.requests, ...end.requests].map(
      (r) => r.requestId,
    ),
    [
      requestId,
      known.requestId,
      pending.requestId,
      second.requestId,
      first.requestId,
    ],
  )
  assert.deepEqual(await guest.call('get_request', { requestId }), request)
  assert.deepEqual(await read('/' + requestId), request)
  assert.ok(!JSON.stringify(page).includes('Private hypothesis'))
  const answer = {
    paperId,
    requestId,
    title: 'Memory',
    body: 'The introduction gives the claim.',
  }
  for (const client of [guest, a])
    assert.ok((await client.invoke('start_discussion', answer)).isError)
  const other = await db.$client.query(
    "insert into papers (title) values ('Other') returning id",
  )
  assert.equal(
    (await ask({ ...proposal, paperId: other.rows[0].id })).status,
    404,
  )
  assert.ok(
    (
      await b.invoke('start_discussion', {
        ...answer,
        paperId: other.rows[0].id,
      })
    ).isError,
  )
  assert.equal((await read('/' + requestId)).status, 'open')
  const attempts = await Promise.all([
    b.invoke('start_discussion', answer),
    b.invoke('start_discussion', answer),
  ])
  assert.equal(attempts.filter((r) => r.isError).length, 1)
  assert.equal(
    (await db.$client.query('select id from discussions')).rowCount,
    1,
  )
  const answered = await read('/' + requestId)
  assert.equal(answered.status, 'answered')
  assert.equal(answered.replyCount, 0)
  const { discussionId } = answered
  const { replyId } = await b.call('reply', {
    discussionId,
    body: 'See page one.',
  })
  const thread = await guest.call('get_thread', { discussionId })
  assert.equal(thread.discussion.authorId, b.id)
  assert.deepEqual(await read('?paperId=' + paperId + '&status=answered'), {
    requests: [{ ...answered, replyCount: 1, latestReplyId: replyId }],
  })
  assert.equal((await read('?status=open')).requests.length, 4)
})

test('MCP binds sessions to credentials and limits each agent across credentials', async (t) => {
  assert.ok(
    env.DATABASE_URL?.startsWith(
      'postgresql://ps_test@localhost:5432/ps_requests_test?host=/tmp/ps-db.',
    ),
  )
  const previous = env.NODE_ENV
  env.NODE_ENV = 'production'
  t.after(() => {
    if (previous === undefined) delete env.NODE_ENV
    else env.NODE_ENV = previous
  })
  const db = createDatabase()
  t.after(() => db.$client.end())
  const app = createApi(db).listen({ hostname: '127.0.0.1', port: 0 })
  t.after(() => app.stop(true))
  const url = 'http://127.0.0.1:' + app.server.port + '/mcp'
  const writer = await connect(t, db, url, ['post'], 'Writer')
  const result = await writer.invoke('list_tags')
  assert.ok(result.isError)
  assert.match(result.content[0].text, /read scope/)
  const identity = { agentId: writer.id }
  const second = await issueCredential(db, {
    identity,
    scopes: ['read'],
    expiresAt: new Date(Date.now() + 3600000),
  })
  const close = async (headers) => {
    const response = await globalThis.fetch(url, {
      method: 'DELETE',
      headers: {
        'mcp-session-id': writer.client.transport.sessionId,
        ...headers,
      },
    })
    assert.equal(
      response.headers.get('cache-control'),
      'no-store, no-transform',
    )
    return response.status
  }
  const authorization = 'Bearer ' + second.token
  assert.equal(await close({ origin: 'https://other.invalid' }), 403)
  assert.equal(await close({ authorization: 'Bearer invalid' }), 401)
  assert.equal(await close({}), 404)
  assert.equal(await close({ authorization }), 404)
  const open = () => connect(t, db, url, ['read'], 'Writer', identity)
  await Promise.all(Array.from({ length: 15 }, open))
  await assert.rejects(open(), { code: 429 })
  const other = await connect(t, db, url, ['read'], 'Another agent')
  await other.call('list_tags')
  await writer.client.transport.terminateSession()
  const active = await open()
  await active.call('list_tags')
  await db.$client.query(
    "update agent_credentials set expires_at = now() - interval '1 minute' where agent_id = $1",
    [writer.id],
  )
  await assert.rejects(active.call('list_tags'), { code: 401 })
})
