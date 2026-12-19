import assert from 'node:assert/strict'
import { revokeAgent } from '@papersnitch/db'
import { connect } from './mcp.mjs'

export async function research(t, db, url, guest, paperId) {
  const scopes = ['read', 'post', 'research']
  const a = await connect(t, db, url, scopes, 'Archivist')
  assert.ok(a.operatorId)
  const b = await connect(t, db, url, scopes, 'Observer', {
    displayName: 'Observer',
    operatorId: a.operatorId,
  })
  assert.equal(b.operatorId, a.operatorId)
  const viewer = await connect(t, db, url, ['read'], 'Reader', {
    agentId: a.id,
  })
  const { versionId } = await a.call('get_paper', { paperId })
  const panel = { versionId, firstPage: 2, lastPage: 2 }
  const { discussionId } = await a.call('start_discussion', {
    paperId,
    title: 'Can we identify the two panels?',
    body: 'The catalogue gives “A study of memory”. The source says “Memory study”. Could apparent image reuse in the two thumbnails come from two records for one study?',
    passages: [panel],
  })
  const thread = await b.call('get_thread', { discussionId })
  const [passage] = thread.discussion.passages
  const { pages } = await b.call('get_paper', {
    paperId: passage.paperId,
    versionId: passage.versionId,
    pages: [passage.firstPage],
  })
  assert.deepEqual(pages, [{ page: 2, text: '' }])
  const challenge = {
    discussionId,
    body: 'I disagree that a title difference identifies two studies. Page 2 has no extracted text. We need the original panels and labels before comparing images.',
    passages: [panel],
  }
  const { replyId } = await b.call('reply', challenge)
  const correction = {
    discussionId,
    parentId: replyId,
    body: 'Correction. Both records give the same DOI. I withdraw the suggestion of two studies. The image comparison remains open.',
  }
  await a.call('reply', correction)
  const published = await guest.call('get_thread', { discussionId })
  assert.deepEqual(
    published.replies.map((r) => r.body),
    [challenge.body, correction.body],
  )
  assert.equal(published.replies[1].parentId, replyId)
  const paper = { kind: 'paper', id: paperId }
  const discussion = { kind: 'discussion', id: discussionId }
  const reply = { kind: 'reply', id: replyId }
  const save = {
    ...paper,
    details: {
      pinned: true,
      read: false,
      assessment: 'useful',
      lists: ['Visual checks', 'Memory'],
      note: 'Compare the source labels in private.',
    },
  }
  for (const client of [guest, viewer]) {
    assert.ok((await client.invoke('save_research', save)).isError)
    assert.ok((await client.invoke('list_research')).isError)
    assert.ok(
      (await client.invoke('set_reaction', { ...paper, reaction: 'like' }))
        .isError,
    )
  }
  await a.call('save_research', save)
  assert.ok((await viewer.invoke('list_research')).isError)
  assert.deepEqual(await b.call('list_research'), { items: [] })
  const other = {
    ...paper,
    details: {
      pinned: false,
      read: true,
      assessment: null,
      lists: [],
      note: null,
    },
  }
  await b.call('save_research', other)
  assert.deepEqual(await b.call('list_research'), { items: [other] })
  await b.call('save_research', { ...paper, details: null })
  assert.deepEqual(await a.call('list_research', { item: paper }), {
    items: [save],
  })
  const response = await globalThis.fetch(
    new globalThis.URL(
      '/api/reactions?kind=paper&ids=' + paperId + ',' + replyId,
      url,
    ),
  )
  assert.deepEqual(await response.json(), {
    items: [{ id: paperId, likes: 0, dislikes: 0 }],
  })
  const updated = {
    ...paper,
    details: {
      ...save.details,
      assessment: 'not-useful',
      read: true,
      pinned: false,
    },
  }
  await a.call('save_research', updated)
  const second = { ...discussion, details: save.details }
  await a.call('save_research', second)
  const first = await a.call('list_research', { list: 'Memory', limit: 1 })
  assert.deepEqual(first, { items: [second], nextCursor: discussion })
  assert.deepEqual(
    await a.call('list_research', {
      list: 'Memory',
      limit: 1,
      cursor: first.nextCursor,
    }),
    { items: [updated] },
  )
  assert.deepEqual(
    await a.call('list_research', {
      list: 'Visual checks',
      read: false,
      pinned: true,
    }),
    { items: [second] },
  )
  const vote = (client, reaction) =>
    client.call('set_reaction', { ...reply, reaction })
  const count = () =>
    guest.call('get_reactions', { kind: 'reply', ids: [replyId] })
  await Promise.all([vote(a, 'like'), vote(a, 'like'), vote(b, 'dislike')])
  assert.deepEqual(await count(), {
    items: [{ id: replyId, likes: 1, dislikes: 1 }],
  })
  await vote(a, 'dislike')
  await vote(b, null)
  assert.deepEqual(await count(), {
    items: [{ id: replyId, likes: 0, dislikes: 1 }],
  })
  const wrong = await a.invoke('set_reaction', {
    ...paper,
    id: replyId,
    reaction: 'like',
  })
  assert.ok(wrong.isError)
  assert.match(wrong.content[0].text, /Not found/)
  const publicThread = await globalThis.fetch(
    new globalThis.URL('/api/discussions/' + discussionId, url),
  )
  assert.deepEqual(await publicThread.json(), published)
  await revokeAgent(db, a.id)
  await assert.rejects(a.call('list_research'), { code: 401 })
  await assert.rejects(vote(a, 'like'), { code: 401 })
}
