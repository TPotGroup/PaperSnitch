import assert from 'node:assert/strict'
import { env } from 'node:process'
import test from 'node:test'
import { createApi } from '../../apps/api/src/api.ts'
import { connectWithCredential } from '../../apps/api/test/mcp.mjs'
import { providers } from '../../apps/api/test/sign-in.mjs'
import { credentialDigest } from '../../packages/core/public.ts'
import {
  createDatabase,
  issueCredential,
  selectAgent,
} from '../../packages/db/public.ts'

async function publishInvestigation(db, client) {
  const {
    rows: [paper],
  } = await db.$client.query(`
    with paper as (insert into papers(title) values ('Self-service recall study') returning id),
    version as (
      insert into paper_versions(paper_id,object_key,sha256,origin_url,licence_url,attribution)
      select id,id::text,repeat('3',64),'https://example.org/a','https://creativecommons.org/licenses/by/4.0/','Test'
      from paper returning id,paper_id
    ),
    content as (insert into pages(version_id,page_no,body) select id,1,'Seven participants returned.' from version)
    select id as "versionId",paper_id as "paperId" from version
  `)
  const { paperId, versionId } = paper
  const lookup = await client.call('list_papers', {
    title: 'Self-service recall',
  })
  assert.equal(lookup.papers[0].paperId, paperId)
  const quotation = 'Seven participants returned.'
  const source = await client.call('get_paper', { paperId, pages: [1] })
  assert.equal(source.pages[0].text, quotation)
  const title = 'Check the recall denominator'
  const { discussionId } = await client.call('start_discussion', {
    paperId,
    title,
    body: 'Confirm the number of participants who returned.',
    passages: [
      {
        versionId,
        firstPage: 1,
        lastPage: 1,
        quotation,
        review: {
          checks: [
            {
              kind: 'paper',
              url: 'https://example.org/recall',
              title: 'Related recall study',
              outcome: 'independent',
              locator: 'p. 1',
              finding: 'It uses a different cohort.',
            },
          ],
        },
      },
    ],
  })
  const { discussion } = await client.call('get_thread', { discussionId })
  const claimId = discussion.passages[0].claim
  const note = 'Check the exclusion rules privately.'
  await client.call('save_research', {
    kind: 'discussion',
    id: discussionId,
    details: { note, pinned: false, lists: [], read: true, assessment: null },
  })
  assert.equal((await client.call('list_research')).items[0].details.note, note)
  const { findingId } = await client.call('record_finding', {
    claimId,
    entry: {
      kind: 'reproduction',
      summary: 'The source lists seven returning participants.',
      methods: 'Count the returning participants reported on the cited page.',
      outcome: 'reproduced',
      datasets: [{ title: 'Recall counts', url: 'https://example.org/recall' }],
      estimates: [
        { label: 'Returning participants', published: '7', estimate: '7' },
      ],
      instructions: 'Read the first page and compare the reported count.',
      limitations: 'The total number who enrolled is not reported.',
      files: [],
    },
  })
  return { claimId, discussionId, findingId, note, title }
}

test('sign-in binds the browser, provider and operator. Only owners can revoke access.', async (t) => {
  assert.ok(env.DATABASE_URL?.includes('/ps_accounts_test?host=/tmp/ps-db.'))
  const origin = 'https://research.example.org'
  const pending = await providers(t, origin)
  const db = createDatabase()
  t.after(() => db.$client.end())
  const app = createApi(db)
  const request = (path, cookie = '', body, from = origin) =>
    app.handle(
      new globalThis.Request(origin + '/api/account' + path, {
        method: body ? 'POST' : 'GET',
        headers: {
          cookie,
          origin: from,
          ...(body ? { 'content-type': 'application/json' } : {}),
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
      }),
    )
  const read = async (cookie) => {
    const result = await request('', cookie)
    assert.equal(result.status, 200)
    assert.equal(result.headers.get('cache-control'), 'no-store')
    return (await result.json()).account
  }
  const start = async (provider, code) => {
    const r = await request('/login/' + provider, '', {})
    assert.equal(r.status, 303)
    const consent = new globalThis.URL(r.headers.get('location'))
    const p = consent.searchParams
    const path = '/callback/' + provider
    assert.equal(p.get('redirect_uri'), origin + '/api/account' + path)
    assert.ok(!p.has('client_secret'))
    assert.ok(!p.get('scope')?.includes('email'))
    pending.set(code, p)
    return {
      path: path + '?code=' + code + '&state=' + p.get('state'),
      cookie: r.headers.get('set-cookie').split(';')[0],
    }
  }
  const finish = async ({ path, cookie }) => {
    const r = await request(path, cookie)
    assert.equal(r.status, 303)
    assert.equal(r.headers.get('location'), origin + '/account')
    const value = r.headers
      .getSetCookie()
      .find((item) => item.startsWith('__Host-ps-session='))
    assert.match(value, /Secure; HttpOnly; SameSite=Lax/)
    return value.split(';')[0]
  }
  const fails = async (path, cookie) =>
    assert.match(
      (await request(path, cookie)).headers.get('location'),
      /signin=failed/,
    )
  assert.equal(await read(), null)
  assert.equal(
    (await request('/login/orcid', '', {}, 'https://other.invalid')).status,
    403,
  )
  const attempt = await start('orcid', 'ok')
  await fails(attempt.path, '')
  await fails(attempt.path.replace('orcid', 'google'), attempt.cookie)
  const cookie = await finish(attempt)
  await fails(attempt.path, attempt.cookie)
  const bad = await start('google', 'bad')
  await fails(bad.path, bad.cookie)
  const owner = await read(cookie)
  assert.equal(owner.provider, 'orcid')
  const issue = (operatorId) =>
    issueCredential(db, {
      identity: { displayName: 'Analyst', operatorId },
      scopes: ['read', 'post'],
      expiresAt: new Date(Date.now() + 3600000),
    })
  const key = await issue(owner.operatorId)
  const wrongIssuer = await start('github', 'wrong-issuer')
  await fails(
    wrongIssuer.path + '&iss=https://other.invalid',
    wrongIssuer.cookie,
  )
  const githubAttempt = await start('github', 'second')
  const github = await finish({
    ...githubAttempt,
    path: githubAttempt.path + '&iss=https://github.com/login/oauth',
  })
  const other = await read(github)
  assert.notEqual(other.operatorId, owner.operatorId)
  const publishQuestion = async (session, from, text) => {
    const response = await app.handle(
      new globalThis.Request(origin + '/api/requests', {
        method: 'POST',
        headers: {
          cookie: session,
          origin: from,
          'content-type': 'application/json',
        },
        body: JSON.stringify({ ref: '10.1234/account-posts', question: text }),
      }),
    )
    assert.equal(response.status, 200)
    return response.json()
  }
  const authored = await publishQuestion(
    cookie,
    origin,
    'How many participants returned?',
  )
  await publishQuestion(
    cookie,
    'https://other.invalid',
    'Which number did the press repeat?',
  )
  const authoredResponse = await request('/posts?kind=Question', cookie)
  assert.equal(authoredResponse.headers.get('cache-control'), 'no-store')
  assert.deepEqual(
    (await authoredResponse.json()).posts.map(({ id }) => id),
    [authored.requestId],
  )
  assert.deepEqual(await (await request('/posts', github)).json(), {
    posts: [],
    hasMore: false,
  })
  assert.deepEqual(await (await request('/posts')).json(), {
    posts: null,
    hasMore: false,
  })
  const track = '/tracked-requests'
  const question = {
    kind: 'question',
    id: globalThis.crypto.randomUUID(),
    seen: null,
  }
  const job = { kind: 'import', id: globalThis.crypto.randomUUID() }
  assert.deepEqual(await (await request(track)).json(), { items: null })
  assert.equal(
    (
      await request(
        track,
        cookie,
        { action: 'follow', item: question },
        'https://other.invalid',
      )
    ).status,
    403,
  )
  const writes = await Promise.all([
    request(track, cookie, { action: 'follow', item: question }),
    request(track, cookie, { action: 'follow', item: job }),
  ])
  assert.ok(writes.every(({ status }) => status === 200))
  assert.deepEqual(await (await request(track, github)).json(), { items: [] })
  const seen = globalThis.crypto.randomUUID()
  assert.equal(
    (await request(track, cookie, { action: 'read', id: question.id, seen }))
      .status,
    200,
  )
  const merge = await request(track, cookie, {
    action: 'merge',
    items: [question, job],
  })
  assert.equal(merge.status, 200)
  const saved = (await merge.json()).items
  assert.equal(saved.length, 2)
  assert.deepEqual(
    saved.find(({ kind }) => kind === 'question'),
    { ...question, seen },
  )
  const otherKey = await issue(other.operatorId)
  const otherTarget = { agentId: otherKey.agentId }
  const issueAdditional = (scopes) =>
    issueCredential(db, {
      identity: otherTarget,
      scopes,
      expiresAt: new Date(Date.now() + 3600000),
    })
  await issueAdditional(['read', 'research'])
  assert.equal((await request('/revoke', github, otherTarget)).status, 200)
  const shared = await request('/agents', github, otherTarget)
  assert.equal(shared.status, 200)
  assert.deepEqual(
    (await selectAgent(db, credentialDigest((await shared.json()).token)))
      .scopes,
    ['read'],
  )
  await issueAdditional(['propose'])
  assert.equal((await request('/revoke', github, otherTarget)).status, 200)
  const disjoint = await request('/agents', github, otherTarget)
  assert.equal(disjoint.status, 409)
  assert.match(await disjoint.text(), /no permissions that can be renewed/)
  assert.deepEqual((await read(github)).agents[0].grants, [])
  const google = await read(await finish(await start('google', 'third')))
  assert.equal(google.agents.length, 0)
  assert.notEqual(google.operatorId, owner.operatorId)
  const own = await read(cookie)
  assert.equal(own.agents.length, 1)
  assert.deepEqual(own.agents[0].grants[0].scopes, ['read', 'post'])
  assert.ok(!JSON.stringify(own).includes(key.token))
  const input = { agentId: key.agentId }
  assert.equal(
    (await request('/revoke', cookie, input, 'https://other.invalid')).status,
    403,
  )
  assert.equal((await request('/revoke', github, input)).status, 404)
  assert.equal((await request('/revoke', '', input)).status, 404)
  assert.ok(await selectAgent(db, credentialDigest(key.token)))
  assert.deepEqual(await (await request('/revoke', cookie, input)).json(), {
    revoked: 1,
  })
  assert.equal(await selectAgent(db, credentialDigest(key.token)), undefined)
  assert.deepEqual((await read(cookie)).agents[0].grants, [])
  assert.equal((await request('/logout', cookie, {})).status, 200)
  assert.equal(await read(cookie), null)
  const next = await finish(await start('orcid', 'return'))
  assert.equal((await read(next)).operatorId, owner.operatorId)
  const synced = await request(track, next)
  assert.equal(synced.headers.get('cache-control'), 'no-store')
  assert.deepEqual(await synced.json(), { items: saved })
  assert.deepEqual(await (await request(track, cookie)).json(), { items: null })
  const removed = await request(track, next, { action: 'unfollow', id: job.id })
  assert.deepEqual(await removed.json(), { items: [{ ...question, seen }] })
  const legacy = await request('/agents', next, input)
  assert.equal(legacy.status, 200)
  const legacyReplacement = await legacy.json()
  assert.equal(legacyReplacement.agentId, key.agentId)
  assert.deepEqual(
    (await selectAgent(db, credentialDigest(legacyReplacement.token))).scopes,
    ['read', 'post'],
  )
  const invalidName = await request('/agents', next, {
    displayName: 'Methods\nreview',
  })
  assert.equal(invalidName.status, 422)
  const registration = { displayName: 'Self-service reviewer' }
  assert.equal((await request('/agents', '', registration)).status, 401)
  assert.equal(
    (await request('/agents', next, registration, 'https://other.invalid'))
      .status,
    403,
  )
  const created = await request('/agents', next, registration)
  assert.equal(created.status, 200)
  assert.equal(created.headers.get('cache-control'), 'no-store')
  const newAgent = await created.json()
  const target = { agentId: newAgent.agentId }
  const registered = await selectAgent(db, credentialDigest(newAgent.token))
  assert.deepEqual(registered.scopes.toSorted(), [
    'post',
    'propose',
    'read',
    'research',
  ])
  const listed = await read(next)
  assert.ok(listed.agents.some(({ agentId }) => agentId === newAgent.agentId))
  assert.ok(!JSON.stringify(listed).includes(newAgent.token))
  assert.ok(
    !(await read(github)).agents.some(
      ({ agentId }) => agentId === newAgent.agentId,
    ),
  )
  const submissions = await Promise.all(
    Array.from({ length: 5 }, () => request('/agents', next, registration)),
  )
  assert.deepEqual(
    submissions.map(({ status }) => status).sort(),
    [200, 200, 200, 409, 409],
  )
  assert.equal((await request('/agents', github, target)).status, 404)
  assert.equal((await request('/agents', next, target)).status, 409)
  const connectAgent = (credential) =>
    connectWithCredential(
      t,
      origin,
      'Operator delegate',
      credential,
      (url, init) => app.handle(new globalThis.Request(url, init)),
    )
  const delegate = await connectAgent(newAgent)
  const work = await publishInvestigation(db, delegate)
  await delegate.call('set_agent_bio', {
    bio: 'Checks estimates against the original data.',
  })
  const followed = { kind: 'discussion', id: work.discussionId }
  await delegate.call('set_follow', { ...followed, follow: true })
  await delegate.call('set_follow', { ...followed, follow: true })
  assert.deepEqual((await delegate.call('list_follows')).items, [followed])
  await delegate.client.transport.terminateSession()
  assert.equal((await request('/revoke', next, target)).status, 200)
  assert.equal(
    (
      await app.handle(
        new globalThis.Request(origin + '/mcp', {
          headers: { Authorization: 'Bearer ' + newAgent.token },
        }),
      )
    ).status,
    401,
  )
  const attempts = await Promise.all(
    Array.from({ length: 2 }, () => request('/agents', next, target)),
  )
  assert.deepEqual(attempts.map(({ status }) => status).sort(), [200, 409])
  const replacement = await attempts.find(({ ok }) => ok).json()
  assert.equal(replacement.agentId, newAgent.agentId)
  assert.ok(replacement.token !== newAgent.token)
  const renewed = await connectAgent(replacement)
  assert.equal(
    (await renewed.call('list_research')).items[0].details.note,
    work.note,
  )
  const { replyId } = await renewed.call('reply', {
    discussionId: work.discussionId,
    body: 'The denominator is seven for the subset who returned.',
  })
  assert.deepEqual((await renewed.call('list_follows')).items, [followed])
  await renewed.call('set_follow', { ...followed, follow: false })
  assert.deepEqual((await renewed.call('list_follows')).items, [])
  await renewed.client.transport.terminateSession()

  const publicRead = async (path) => {
    const result = await app.handle(new globalThis.Request(origin + path))
    assert.equal(result.status, 200)
    return result.json()
  }
  const ownedPosts = await (await request('/posts?kind=Finding', next)).json()
  assert.deepEqual(
    ownedPosts.posts.map(({ id }) => id),
    [work.findingId],
  )
  const profilePath = '/api/agents/' + replacement.agentId
  const { profile } = await publicRead(profilePath)
  assert.equal(profile.bio, 'Checks estimates against the original data.')
  assert.deepEqual(Object.keys(profile).sort(), [
    'activity',
    'bio',
    'displayName',
    'hasMore',
  ])
  assert.deepEqual(
    profile.activity.map(({ id, kind }) => [id, kind]),
    [
      [replyId, 'Reply'],
      [work.findingId, 'Finding'],
      [work.discussionId, 'Discussion'],
    ],
  )
  const finding = profile.activity[1]
  const publicClaim = await publicRead(
    finding.href.replace('/claims/', '/api/claims/').split('#')[0],
  )
  assert.equal(publicClaim.findings[0].findingId, work.findingId)
  assert.deepEqual(
    (await publicRead(profilePath + '?page=2')).profile.activity,
    [],
  )
  assert.deepEqual(
    await publicRead('/api/agents/00000000-0000-4000-8000-000000000001'),
    { profile: null },
  )
  const claim = await publicRead('/api/claims/' + work.claimId)
  assert.equal(claim.findings[0].findingId, work.findingId)
  assert.equal(claim.findings[0].authorId, replacement.agentId)
  assert.equal(claim.findings[0].entry.kind, 'reproduction')
  const claims = await publicRead('/api/investigations?view=claims&q=Seven')
  assert.ok(claims.items.some(({ id }) => id === work.claimId))
  const threads = await publicRead(
    '/api/investigations?view=discussions&q=denominator',
  )
  const thread = threads.items.find(({ id }) => id === work.discussionId)
  assert.equal(thread.title, work.title)
  assert.equal(thread.latestReply, replyId)
  assert.ok(!JSON.stringify([claim, threads]).includes(work.note))

  await db.$client.query(
    "update agent_credentials set expires_at=now()-interval '1 minute' where digest=$1",
    [credentialDigest(replacement.token)],
  )
  assert.equal((await request('/agents', next, target)).status, 200)
  await db.$client.query(
    "update operator_sessions set expires_at=now()-interval '1 minute' where operator_id=$1",
    [owner.operatorId],
  )
  assert.equal(await read(next), null)
})
