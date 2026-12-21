import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import test from 'node:test'
import {
  getAnalyticsPreference,
  recordPageView,
  setAnalyticsPreference,
  subscribeAnalytics,
} from '../apps/web/src/analytics.ts'
import { fetchPapers } from '../apps/web/src/api/papers/list-papers.ts'
import { verifiedFile } from '../apps/web/src/artifacts.ts'
import { loadUpdates } from '../apps/web/src/follow-updates.ts'
import { targetUrl } from '../apps/web/src/following.ts'
import { savePassage } from '../apps/web/src/shortlist.ts'
import { listPapers } from '../packages/contracts/public.ts'

const a = '11111111-1111-4111-8111-111111111111'
const b = '22222222-2222-4222-8222-222222222222'

function install(t, name, value) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, name)
  Object.defineProperty(globalThis, name, { configurable: true, value })
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, name, previous)
    else Reflect.deleteProperty(globalThis, name)
  })
}

test('a failed read cannot replace a saved passage', (t) => {
  let raw = null
  let fail = false
  install(t, 'sessionStorage', {
    getItem() {
      if (fail) throw Error('unavailable')
      return raw
    },
    setItem(_, value) {
      raw = value
    },
  })
  const save = (id) =>
    savePassage(
      { paperId: id, versionId: id, title: 'Paper' },
      1,
      [0, 3],
      'ABC',
    )
  assert.equal(save(a), true)
  const first = raw
  fail = true
  assert.equal(save(b), false)
  assert.equal(raw, first)
  fail = false
  assert.equal(save(b), true)
  assert.deepEqual(
    JSON.parse(raw).map((x) => x.paperId),
    [a, b],
  )
  raw = 'invalid'
  assert.equal(save(b), false)
  assert.equal(raw, 'invalid')
})

test('an opt-out in another tab stops page views before the storage event arrives', (t) => {
  let value = null
  const storage = {
    getItem: () => value,
    setItem(_, v) {
      value = v
    },
  }
  const tab = Object.assign(new globalThis.EventTarget(), {
    location: { origin: 'https://papersnitch.capy.gg', pathname: '/library' },
  })
  install(t, 'window', tab)
  install(t, 'localStorage', storage)
  install(t, 'document', { createElement: () => ({}), head: { append() {} } })
  assert.equal(getAnalyticsPreference(), null)
  recordPageView()
  assert.equal(tab.dataLayer, undefined)
  setAnalyticsPreference(true)
  assert.equal(getAnalyticsPreference(), true)
  const count = tab.dataLayer.length
  assert.equal(tab.dataLayer.at(-1)[1], 'page_view')
  let refreshed = false
  const unsubscribe = subscribeAnalytics(() => {
    refreshed = true
  })
  value = 'off'
  tab.location.pathname = '/requests'
  recordPageView()
  assert.equal(tab.dataLayer.length, count)
  tab.dispatchEvent(
    Object.assign(new globalThis.Event('storage'), {
      key: 'papersnitch-analytics',
      storageArea: storage,
    }),
  )
  assert.equal(refreshed, true)
  unsubscribe()
  assert.equal(getAnalyticsPreference(), false)
  assert.equal(tab['ga-disable-G-26PCSEQY8T'], true)
})

test('topic links and paper requests preserve exact IDs', async (t) => {
  let query
  t.mock.method(globalThis, 'fetch', async (url) => {
    query = listPapers.query.parse(
      Object.fromEntries(
        new globalThis.URL(url, 'https://example.org').searchParams,
      ),
    )
    return globalThis.Response.json({ papers: [] })
  })
  for (const id of ['a,b', '123', 'true', '[1]', '["old"]', 'A&B']) {
    const topic = { kind: 'topic', title: 'Topic', tagId: id }
    const url = new globalThis.URL(targetUrl(topic), 'https://example.org')
    const tagIds = JSON.parse(url.searchParams.get('tagIds'))
    assert.deepEqual(tagIds, [id])
    await fetchPapers({ tagIds }, new globalThis.AbortController().signal)
    assert.deepEqual(query.tagIds, [id])
  }
  assert.deepEqual(listPapers.query.parse({ tagIds: 'a,b' }).tagIds, ['a', 'b'])
})

test('a file must match both byte counts, including for non-ASCII text', async (t) => {
  const content = 'é'
  const file = {
    artifactId: a,
    path: 'test.txt',
    bytes: 2,
    sha256: createHash('sha256').update(content).digest('hex'),
  }
  const res = { ...file, content, findingId: b }
  t.mock.method(globalThis, 'fetch', async () => globalThis.Response.json(res))
  const signal = new globalThis.AbortController().signal
  assert.equal((await verifiedFile(file, b, signal)).content, content)
  res.bytes = 1
  await assert.rejects(verifiedFile(file, b, signal), /differs/)
})

test('a follow-up with the same selected review changes the read stamp', async (t) => {
  const target = { kind: 'claim', claimId: a, paperId: b, title: 'Claim' }
  const claim = {
    claimId: a,
    paperId: b,
    paperTitle: 'Paper',
    passage: { versionId: b, firstPage: 1, lastPage: 1, quotation: 'Text' },
    discussionPaperId: b,
    discussionId: a,
    replyId: null,
    findings: [],
    questions: [],
  }
  t.mock.method(globalThis, 'fetch', async () =>
    globalThis.Response.json(claim),
  )
  const check = { url: 'https://example.org/report', outcome: 'repeats' }
  const client = {
    query: async () => ({
      links: [],
      impact: {
        reviews: [{ id: b, source: { status: 'match' }, checks: [check] }],
      },
    }),
  }
  const read = async () =>
    (
      await loadUpdates(client, target, new globalThis.AbortController().signal)
    )[0]
  const first = await read()
  check.previous = [{ outcome: 'screened' }]
  const second = await read()
  assert.notEqual(first.summary, second.summary)
  assert.notEqual(first.stamp, second.stamp)
  assert.equal((await read()).stamp, second.stamp)
})
