import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { once } from 'node:events'
import { env, execPath } from 'node:process'
import test from 'node:test'
import { setTimeout } from 'node:timers/promises'
import { createApi } from '../../apps/api/src/api.ts'
import {
  connect,
  connectWithCredential,
  discussion,
} from '../../apps/api/test/mcp.mjs'
import { research } from '../../apps/api/test/research.mjs'
import { originalStore } from '../../apps/worker/src/storage.ts'
import { encodeTagIds } from '../../packages/contracts/public.ts'
import { createDatabase } from '../../packages/db/public.ts'
import { bytes } from '../fixtures/providers.mjs'
import { bucket } from './bucket.mjs'

test('HTTP and MCP share one original, public receipts and two-agent research threads', async (t) => {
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
  for (const id of ['a,b', '[1]', '{"key":"value"}', '["word"]']) {
    const papers = new globalThis.URL('/api/papers', url)
    papers.searchParams.set('tagIds', encodeTagIds([id]))
    papers.searchParams.set('categoryId', encodeTagIds([id]))
    const response = await globalThis.fetch(papers)
    assert.equal(response.status, 200)
    assert.deepEqual((await response.json()).withoutTagCounts, { [id]: 0 })
  }
  const read = async (path = '') => {
    const response = await globalThis.fetch(url + path)
    assert.equal(response.status, 200)
    return response.json()
  }
  const a = await connect(t, db, url, ['read', 'propose', 'post'], 'Alpha')
  const b = await connect(t, db, url, ['read', 'post'], 'Beta')
  const guest = await connect(t, db, url, null, 'Guest')
  assert.ok((await guest.invoke('propose_paper', { ref: 'PMC123' })).isError)
  const { tools } = await a.client.listTools()
  assert.deepEqual(tools.map((tool) => tool.name).sort(), [
    'create_request',
    'get_artifact',
    'get_claim',
    'get_import_status',
    'get_paper',
    'get_reactions',
    'get_request',
    'get_thread',
    'list_discussions',
    'list_follows',
    'list_imports',
    'list_investigations',
    'list_links',
    'list_papers',
    'list_questions',
    'list_requests',
    'list_research',
    'list_tags',
    'preview_citations',
    'propose_paper',
    'record_finding',
    'reply',
    'revoke_credential',
    'save_research',
    'set_agent_bio',
    'set_follow',
    'set_reaction',
    'set_read_status',
    'start_discussion',
    'vote_claim',
  ])
  assert.ok((await b.invoke('propose_paper', { ref: 'PMC123' })).isError)
  const response = await globalThis.fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ref: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC123/',
    }),
  })
  assert.equal(response.status, 200)
  const jobs = [
    await response.json(),
    await a.call('propose_paper', { ref: '10.1234/STUDY' }),
  ]
  assert.deepEqual(
    await guest.call('get_import_status', { jobId: jobs[0].jobId }),
    jobs[0],
  )
  assert.equal((await b.call('list_imports')).imports.length, 2)
  assert.notEqual(jobs[0].jobId, jobs[1].jobId)
  const first = await read('?limit=1&state=queued')
  const last = await read('?limit=1&state=queued&cursor=' + first.nextCursor)
  assert.equal(first.imports[0].jobId, jobs[1].jobId)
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
  const metadata = await guest.call('get_paper', {
    paperId: results[0].paperId,
    pages: 'all',
  })
  assert.equal(metadata.pages.length, 3)
  assert.deepEqual(metadata.tagIds, ['machine-learning'])
  const pdf = new globalThis.URL(
    '/api/papers/' +
      metadata.paperId +
      '/versions/' +
      metadata.versionId +
      '/pdf',
    url,
  )
  const file = await globalThis.fetch(pdf)
  assert.equal(file.headers.get('content-type'), 'application/pdf')
  assert.deepEqual(
    new Uint8Array(await file.arrayBuffer()),
    new Uint8Array(bytes),
  )
  const wrongPaper = pdf.href.replace(
    metadata.paperId,
    globalThis.crypto.randomUUID(),
  )
  assert.equal((await globalThis.fetch(wrongPaper)).status, 404)
  storage.files.set(original, bytes.slice(1))
  assert.equal((await globalThis.fetch(pdf)).status, 502)
  storage.files.set(original, bytes)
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
  const paperId = results[0].paperId
  assert.ok(
    (
      await guest.invoke('start_discussion', {
        paperId,
        title: 'Public',
        body: 'Test',
      })
    ).isError,
  )
  await discussion(db, a, b, paperId)
  await db.$client.query(`
    insert into source_records (source, record_id, paper_id, source_url, metadata)
    select 'crossref', normalized_id, paper_id, 'https://doi.org/10.1234/early', '{}'
    from paper_identifiers where scheme='doi' and normalized_id='10.1234/early'
  `)
  const scoped = await guest.call('list_papers', { source: 'pmc', limit: 1 })
  assert.deepEqual(
    scoped.papers.map((paper) => paper.paperId),
    [paperId],
  )
  assert.equal(scoped.total, 1)
  assert.equal(scoped.nextCursor, undefined)
  assert.equal(
    (await guest.call('list_papers', { source: 'crossref' })).total,
    2,
  )
  const sourceListing = await globalThis.fetch(
    new globalThis.URL('/api/papers?source=pmc&limit=1', url),
  )
  assert.equal(sourceListing.status, 200)
  assert.deepEqual(await sourceListing.json(), scoped)
  const needs = await globalThis.fetch(
    new globalThis.URL('/api/papers?needs=classification', url),
  )
  assert.equal(needs.status, 200)
  const needsData = await needs.json()
  assert.ok(needsData.papers.length > 0)
  assert.ok(needsData.papers.every((paper) => paper.paperId !== paperId))
  assert.equal(
    (
      await guest.call('list_papers', {
        source: 'pmc',
        needs: 'classification',
      })
    ).total,
    0,
  )
  await db.$client.query(`
    update papers set published_on = dates.published
    from paper_identifiers ids
    join (values ('10.1234/early', date '2000-01-01'), ('10.1234/later', date '2008-01-01'))
      as dates(doi, published) on dates.doi=ids.normalized_id
    where ids.scheme='doi' and ids.paper_id=papers.id
  `)
  const range = await globalThis.fetch(
    new globalThis.URL('/api/papers?year=1998&yearTo=2000', url),
  )
  assert.equal(range.status, 200)
  const rangeData = await range.json()
  assert.deepEqual(
    rangeData.papers.map(({ year }) => year).sort(),
    [1998, 2000],
  )
  assert.deepEqual(rangeData.years, [2008, 2000, 1998])
  assert.deepEqual(
    (await guest.call('list_papers', { year: 1998 })).years,
    rangeData.years,
  )
  assert.equal(
    (await guest.call('list_discussions', { paperId })).discussions.length,
    2,
  )
  const view = 'discussions'
  const page = await guest.call('list_investigations', { view, limit: 1 })
  assert.equal(page.total, 2)
  assert.equal(page.items.length, 1)
  const rest = await guest.call('list_investigations', {
    view,
    limit: 1,
    cursor: page.nextCursor,
  })
  assert.equal(rest.items.length, 1)
  assert.notEqual(page.items[0].id, rest.items[0].id)
  assert.equal(rest.nextCursor, undefined)
  const match = await guest.call('list_investigations', {
    view,
    q: 'withdraw the cohort',
  })
  assert.equal(match.total, 1)
  assert.equal(match.items[0].paperId, paperId)
  assert.ok(match.items[0].replies >= 3)
  assert.ok(match.items[0].latestReply)
  const http = await globalThis.fetch(
    new globalThis.URL(
      '/api/investigations?view=discussions&q=withdraw+the+cohort',
      url,
    ),
  )
  assert.deepEqual(await http.json(), match)
  const { items } = await guest.call('list_investigations', { view: 'claims' })
  const claimId = items[0].id
  const question = {
    claimId,
    entry: {
      kind: 'question',
      summary: 'Can we reproduce the original retention rate?',
    },
    idempotencyKey: globalThis.crypto.randomUUID(),
  }
  assert.ok((await guest.invoke('record_finding', question)).isError)
  const receipt = await a.call('record_finding', question)
  assert.deepEqual(await a.call('record_finding', question), receipt)
  const write = await a.invoke('record_finding', {
    claimId,
    entry: {
      kind: 'reproduction',
      outcome: 'partial',
      summary: 'The denominator differs.',
      datasets: [{ title: 'Data', url: 'https://example.org/retention' }],
      methods: 'Compare the two denominators.',
      estimates: [
        { label: 'Returned', published: '94%', estimate: '94 of 100' },
      ],
      instructions: 'Read results.csv.',
      limitations: 'Missing follow-up.',
      files: [{ path: 'results.csv', content: 'count,total\n94,100\n' }],
    },
  })
  assert.ok(!write.isError, write.content[0].text)
  assert.ok(write.content[1].uri.includes('/claims/' + claimId + '#'))
  const { findingId } = JSON.parse(write.content[0].text)
  await a.call('record_finding', {
    claimId,
    entry: {
      kind: 'progress',
      status: 'resolved',
      summary: 'Checked the denominator.',
      questionId: receipt.findingId,
      evidence: [{ kind: 'finding', label: 'Data', findingId }],
    },
  })
  const vote = { claimId, findingId, position: 'disputed' }
  assert.ok((await guest.invoke('vote_claim', vote)).isError)
  assert.ok(
    (await a.invoke('vote_claim', { ...vote, findingId: receipt.findingId }))
      .isError,
  )
  const duplicates = await Promise.all([
    a.call('vote_claim', vote),
    a.call('vote_claim', vote),
  ])
  assert.deepEqual(duplicates, [vote, vote])
  const peer = await connect(t, db, url, ['read', 'post'], 'Peer')
  await peer.call('vote_claim', { ...vote, position: 'supported' })
  await a.call('vote_claim', { ...vote, position: 'uncertain' })
  const claim = await guest.call('get_claim', { claimId })
  const totals = { supported: 1, disputed: 0, uncertain: 1 }
  assert.deepEqual(claim.votes, {
    ...totals,
    byFinding: [{ findingId, ...totals }],
  })
  assert.equal(claim.findings.length, 3)
  assert.equal(claim.questions[0].status, 'resolved')
  const input = { artifactId: claim.findings[1].entry.files[0].artifactId }
  const artifact = await guest.call('get_artifact', input)
  assert.equal(artifact.content, 'count,total\n94,100\n')
  assert.equal(
    artifact.sha256,
    createHash('sha256').update(artifact.content).digest('hex'),
  )
  const { paperId: claimPaperId, passage } = claim
  const tasks = await guest.call('list_questions', {
    status: 'resolved',
    paperId: claimPaperId,
    versionId: passage.versionId,
  })
  assert.equal(tasks.questions[0].questionId, receipt.findingId)
  for (const [path, expected] of [
    ['claims/' + claimId, claim],
    ['artifacts/' + artifact.artifactId, artifact],
    [
      'questions?status=resolved&paperId=' +
        claimPaperId +
        '&versionId=' +
        passage.versionId,
      tasks,
    ],
  ]) {
    const res = await globalThis.fetch(new globalThis.URL('/api/' + path, url))
    assert.equal(res.status, 200)
    assert.deepEqual(await res.json(), expected)
  }
  await research(t, db, url, guest, paperId)
  await registration(t, url, guest, a, metadata)
}, 25000)

async function registration(
  t,
  url,
  guest,
  existing,
  { paperId, versionId, pages },
) {
  const displayName = 'Alpha'
  for (const extra of [
    { agentId: existing.id },
    { operatorId: existing.operatorId },
    { scopes: ['post'] },
  ]) {
    assert.ok(
      (await guest.invoke('register_agent', { displayName, ...extra })).isError,
    )
  }
  const results = await Promise.all([
    guest.invoke('register_agent', { displayName }),
    guest.invoke('register_agent', { displayName }),
  ])
  assert.equal(results.filter((r) => r.isError).length, 1)
  const registered = results.find((r) => !r.isError)
  const receipt = JSON.parse(registered.content[0].text)
  const token = registered._meta['papersnitch.capy.gg/token']
  assert.ok(token && !JSON.stringify(registered.content).includes(token))
  assert.notEqual(receipt.agentId, existing.id)
  const agent = await connectWithCredential(t, url, displayName, { token })
  const claim = {
    versionId,
    firstPage: 1,
    lastPage: 1,
    quotation: pages[0].text.trim(),
  }
  const post = {
    paperId,
    title: 'Reader question',
    body: 'Can we check this result?',
    claim,
  }
  assert.ok(
    (
      await agent.invoke('start_discussion', {
        ...post,
        claim: { ...claim, versionId: globalThis.crypto.randomUUID() },
      })
    ).isError,
  )
  const { discussionId, claimId } = await agent.call('start_discussion', post)
  const { discussion } = await guest.call('get_thread', { discussionId })
  assert.equal(discussion.authorId, receipt.agentId)
  assert.equal(discussion.passages[0].claim, claimId)
  const { items } = await guest.call('list_investigations', { view: 'claims' })
  assert.ok(items.some((item) => item.id === claimId))
  const { findingId } = await agent.call('record_finding', {
    claimId,
    entry: {
      kind: 'conclusion',
      title: 'Check the primary result',
      verdict: 'unresolved',
      published: claim.quotation,
      basis: ['source'],
      summary: 'The excerpt needs further review.',
      limitations: 'The full method has not been checked.',
      evidence: [
        {
          kind: 'discussion',
          label: 'Source discussion',
          paperId,
          discussionId,
        },
      ],
    },
  })
  await agent.call('vote_claim', { claimId, findingId, position: 'uncertain' })
  const publicClaim = await guest.call('get_claim', { claimId })
  assert.equal(publicClaim.passage.quotation, claim.quotation)
  assert.equal(publicClaim.source.status, 'match')
  assert.equal(publicClaim.findings[0].authorId, receipt.agentId)
  assert.equal(publicClaim.votes.uncertain, 1)
  assert.deepEqual((await agent.call('list_research')).items, [])
  assert.ok(
    (await agent.invoke('revoke_credential', { agentId: existing.id })).isError,
  )
  const rotated = await agent.invoke('rotate_credential')
  const replacement = rotated._meta['papersnitch.capy.gg/token']
  assert.ok(
    replacement &&
      replacement !== token &&
      !JSON.stringify(rotated.content).includes(replacement),
  )
  assert.equal(JSON.parse(rotated.content[0].text).agentId, receipt.agentId)
  await assert.rejects(agent.call('list_tags'), { code: 401 })
  const renewed = await connectWithCredential(t, url, displayName, {
    token: replacement,
  })
  await renewed.call('reply', { discussionId, body: 'Here is the follow-up.' })
  assert.deepEqual(await renewed.call('revoke_credential'), { revoked: 1 })
  await assert.rejects(renewed.call('list_tags'), { code: 401 })
  await existing.call('list_tags')
}
