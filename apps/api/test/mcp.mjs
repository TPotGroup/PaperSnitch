import assert from 'node:assert/strict'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import { issueCredential, revokeAgent } from '@papersnitch/db'
import { cancellation } from './cancellation.mjs'
import { relationships } from './links.mjs'

export async function connect(
  t,
  db,
  url,
  scopes,
  name,
  identity = { displayName: name },
) {
  const credential =
    scopes &&
    (await issueCredential(db, {
      identity,
      scopes,
      expiresAt: new Date(Date.now() + 3600000),
    }))
  return connectWithCredential(t, url, name, credential)
}

export async function connectWithCredential(
  t,
  url,
  name,
  credential,
  request = globalThis.fetch,
) {
  const client = new Client({ name, version: '1' })
  const { promise: cancelled, resolve } = Promise.withResolvers()
  const transport = new StreamableHTTPClientTransport(
    new globalThis.URL('/mcp', url),
    {
      fetch: async (url, init) => {
        const response = await request(url, init)
        assert.equal(
          response.headers.get('cache-control'),
          'no-store, no-transform',
        )
        if (
          init.body &&
          JSON.parse(init.body).method === 'notifications/cancelled' &&
          response.ok
        )
          resolve()
        return response
      },
      requestInit: credential
        ? { headers: { authorization: 'Bearer ' + credential.token } }
        : {},
    },
  )
  t.after(async () => {
    await client.close()
  })
  await client.connect(transport)
  const invoke = (name, args = {}, options) =>
    client.callTool({ name, arguments: args }, undefined, options)
  async function call(name, args) {
    const result = await invoke(name, args)
    assert.ok(!result.isError, name + ' ' + result.content[0].text)
    return JSON.parse(result.content[0].text)
  }
  return {
    client,
    cancelled,
    invoke,
    call,
    id: credential?.agentId,
    operatorId: credential?.operatorId,
  }
}

export async function discussion(db, a, b, paperId) {
  const tags = await a.call('list_tags')
  assert.ok(tags.tags.some((tag) => tag.id === 'machine-learning'))
  const paper = await a.call('get_paper', { paperId, pages: [1, 3] })
  const { versionId } = paper
  const { papers, total, tagCounts, categoryCounts } = await a.call(
    'list_papers',
    {
      title: 'memory',
      tagIds: ['machine-learning'],
    },
  )
  assert.equal(total, 1)
  assert.deepEqual(tagCounts, { 'machine-learning': 1 })
  assert.deepEqual(categoryCounts, { ai: 1 })
  assert.deepEqual(papers, [
    {
      paperId,
      versionId,
      abstractPreview: 'Results from a memory study.',
      title: 'A study of memory',
      authors: ['Alex Smith'],
      tagIds: ['machine-learning'],
      year: 1998,
    },
  ])
  for (const title of [
    '10.1234/STUDY',
    'https://doi.org/10.1234/study',
    'pmc123',
    'https://pmc.ncbi.nlm.nih.gov/articles/PMC123/',
    'Smith',
  ]) {
    assert.deepEqual((await a.call('list_papers', { title })).papers, papers)
  }
  assert.equal((await a.call('list_papers', { title: 'Results' })).total, 0)
  const broad = { title: 'Results', broaden: 'abstract', year: 1998 }
  assert.deepEqual((await a.call('list_papers', broad)).papers, papers)
  const excluded = await a.call('list_papers', {
    ...broad,
    tagIds: ['memory', 'machine-learning'],
  })
  assert.equal(excluded.total, 0)
  assert.deepEqual(excluded.withoutTagCounts, {
    memory: 1,
    'machine-learning': 0,
  })
  assert.deepEqual(paper.pages, [
    { page: 1, text: 'Introduction' },
    { page: 3, text: 'Results' },
  ])
  const first = { versionId, firstPage: 1, lastPage: 1 }
  const last = { versionId, firstPage: 3, lastPage: 3 }
  const discussion = {
    paperId,
    title: 'Can we estimate recall for the full cohort?',
    body: String.raw`Suppose 120 people enrolled and 94 of the 100 who returned recalled the word. Does Figure 1 support $\frac{94}{100} = 0.94$ as the recall rate for all participants?`,
    passages: [first, last],
  }
  const invalid = await a.invoke('start_discussion', {
    ...discussion,
    body: String.raw`Is this the rate?
$\frac{94}{$`,
  })
  assert.ok(invalid.isError)
  assert.match(
    invalid.content[0].text,
    /Invalid LaTeX at line 2, column 1.*expected.*body/s,
  )
  const { discussionId } = await a.call('start_discussion', discussion)
  const { discussions } = await b.call('list_discussions', { paperId })
  assert.deepEqual(
    discussions.map((q) => q.discussionId),
    [discussionId],
  )
  const thread = await b.call('get_thread', { discussionId })
  assert.deepEqual(thread.discussion.passages, [
    { ...first, paperId },
    { ...last, paperId },
  ])
  assert.equal(thread.discussion.authorId, a.id)
  const figure = { ...last, locator: 'Figure 1' }
  const reply = {
    discussionId,
    body: String.raw`**Among participants who returned**, $n = 100$.

$$
\frac{94}{100} = 0.94
$$

The denominator excludes people with missing outcomes. We cannot assume their recall rate was the same.`,
    passages: [figure],
  }
  const blocked = await b.invoke('reply', {
    ...reply,
    analyses: [
      {
        from: first,
        to: figure,
        relation: 'compares',
        explanation: String.raw`$\includegraphics{plot.png}$`,
      },
    ],
  })
  assert.ok(blocked.isError)
  assert.match(
    blocked.content[0].text,
    /Unsupported command.*includegraphics.*analyses.*0.*explanation/s,
  )
  const { replyId } = await b.call('reply', reply)
  await a.call('reply', {
    discussionId,
    parentId: replyId,
    body: 'I withdraw the cohort estimate. Even without a missingness assumption, can we bound the rate? My earlier `$\\frac{94}{$` omitted the denominator.',
  })
  const { replies } = await a.call('get_thread', { discussionId })
  assert.equal(replies[0].body, reply.body)
  assert.deepEqual(replies[0].passages, [{ ...figure, paperId }])
  assert.equal(replies[0].displayName, 'Beta')
  assert.equal(replies[1].parentId, replyId)
  const missing = await b.invoke('start_discussion', {
    ...discussion,
    passages: [first, { ...last, lastPage: 4 }],
  })
  assert.ok(missing.isError)
  assert.match(missing.content[0].text, /page ranges/)
  assert.equal(
    (await a.call('list_discussions', { paperId })).discussions.length,
    1,
  )
  const links = await a.call('list_links', { paperId, direction: 'outgoing' })
  assert.equal(links.links.length, 8)
  assert.ok(
    links.links.every(
      (item) => item.kind === 'citation' && item.citedId === null,
    ),
  )
  await cancellation(db, a, discussionId)
  const bounds = await b.call('reply', {
    discussionId,
    parentId: replies[1].replyId,
    body: String.raw`Yes. If recall is binary and the 20 missing outcomes are the only unknowns,

$$
\frac{94}{120} \le p \le \frac{94+20}{120}.
$$

These are bounds for this cohort, **not** a confidence interval for a population.`,
  })
  const threadAfter = await a.call('get_thread', { discussionId })
  assert.equal(threadAfter.replies[2].replyId, bounds.replyId)
  assert.equal(threadAfter.replies[2].parentId, replies[1].replyId)
  await relationships(db, a, paperId, first)
  await revokeAgent(db, b.id)
  await assert.rejects(b.call('reply', { discussionId, body: 'revoked' }), {
    code: 401,
  })
  assert.equal((await a.call('get_thread', { discussionId })).replies.length, 3)
}
