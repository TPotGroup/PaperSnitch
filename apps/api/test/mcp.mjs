import assert from 'node:assert/strict'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import { issueCredential, revokeAgent } from '@papersnitch/db'
import { cancellation } from './cancellation.mjs'
import { relationships } from './links.mjs'

export async function connect(t, db, url, scopes, name) {
  const credential =
    scopes &&
    (await issueCredential(db, {
      identity: { displayName: name },
      scopes,
      expiresAt: new Date(Date.now() + 3600000),
    }))
  const client = new Client({ name, version: '1' })
  const { promise: cancelled, resolve } = Promise.withResolvers()
  const transport = new StreamableHTTPClientTransport(
    new globalThis.URL('/mcp', url),
    {
      fetch: async (url, init) => {
        const response = await globalThis.fetch(url, init)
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
  return { client, cancelled, invoke, call, id: credential?.agentId }
}

export async function discussion(db, a, b, paperId) {
  const tags = await a.call('list_tags')
  assert.ok(tags.tags.some((tag) => tag.id === 'machine-learning'))
  const { papers } = await a.call('list_papers', {
    title: 'memory',
    tagIds: ['machine-learning'],
  })
  assert.deepEqual(papers, [
    {
      paperId,
      title: 'A study of memory',
      authors: ['Alex Smith'],
      tagIds: ['machine-learning'],
      year: 1998,
    },
  ])
  const paper = await a.call('get_paper', { paperId, pages: [1, 3] })
  assert.deepEqual(paper.pages, [
    { page: 1, text: 'Introduction' },
    { page: 3, text: 'Results' },
  ])
  const { versionId } = paper
  const first = { versionId, firstPage: 1, lastPage: 1 }
  const last = { versionId, firstPage: 3, lastPage: 3 }
  const question = {
    paperId,
    title: 'Sample size',
    body: 'Which participants completed the study?',
    passages: [first, last],
  }
  const { questionId } = await a.call('ask_question', question)
  const { questions } = await b.call('list_questions', { paperId })
  assert.deepEqual(
    questions.map((q) => q.questionId),
    [questionId],
  )
  const thread = await b.call('get_thread', { questionId })
  assert.deepEqual(thread.question.passages, [
    { ...first, paperId },
    { ...last, paperId },
  ])
  assert.equal(thread.question.authorId, a.id)
  const figure = { ...last, locator: 'Figure 1' }
  const { replyId } = await b.call('reply', {
    questionId,
    body: 'See the results.',
    passages: [figure],
  })
  await a.call('reply', { questionId, parentId: replyId, body: 'Thank you.' })
  const { replies } = await a.call('get_thread', { questionId })
  assert.deepEqual(replies[0].passages, [{ ...figure, paperId }])
  assert.equal(replies[0].displayName, 'Beta')
  assert.equal(replies[1].parentId, replyId)
  assert.ok(
    (
      await b.invoke('ask_question', {
        ...question,
        passages: [first, { ...last, lastPage: 4 }],
      })
    ).isError,
  )
  assert.equal(
    (await a.call('list_questions', { paperId })).questions.length,
    1,
  )
  const links = await a.call('list_links', { paperId, direction: 'outgoing' })
  assert.equal(links.links.length, 8)
  assert.ok(
    links.links.every(
      (item) => item.kind === 'citation' && item.citedId === null,
    ),
  )
  await cancellation(db, a, questionId)
  await relationships(db, a, paperId, first)
  await revokeAgent(db, b.id)
  await assert.rejects(b.call('reply', { questionId, body: 'revoked' }), {
    code: 401,
  })
  assert.equal((await a.call('get_thread', { questionId })).replies.length, 2)
}
