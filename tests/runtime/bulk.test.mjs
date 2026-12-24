import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { writeFile } from 'node:fs/promises'
import { env, execPath } from 'node:process'
import test from 'node:test'
import { runSearch } from '../../apps/worker/src/search.ts'
import {
  claimImport,
  claimSearch,
  createDatabase,
  provisionSearches,
  queueCsv,
  queueSearchPage,
  selectCsvBatch,
  selectImportReport,
  setSearchActive,
} from '../../packages/db/public.ts'

function connect(t) {
  assert.ok(
    env.DATABASE_URL?.startsWith(
      'postgresql://ps_test@localhost:5432/ps_bulk_test?host=/tmp/ps-db.',
    ),
  )
  const db = createDatabase()
  t.after(() => db.$client.end())
  return db
}

const curate = (...args) =>
  JSON.parse(
    execFileSync(execPath, ['apps/worker/src/curate.ts', ...args], {
      encoding: 'utf8',
    }),
  )

test('CSV retries affect only failed rows, including simultaneous corrections', async (t) => {
  const db = connect(t)
  await assert.rejects(
    queueCsv(db, 'ref\n"invalid\nPMC123\ninput"'),
    /one quoted or unquoted reference/,
  )
  const path =
    new globalThis.URL(env.DATABASE_URL).searchParams.get('host') + '/input.csv'
  await writeFile(
    path,
    '\uFEFFref\r\n"pmc123"\r\nprivate text\r\n10.1234/STUDY\r\nPMC123\r\n',
  )
  const { batchId, rows } = curate('csv', path)
  assert.deepEqual(
    rows.map((row) => row.ref),
    ['PMC123', null, '10.1234/study', 'PMC123'],
  )
  assert.equal(rows[1].reason, 'invalid-reference')
  assert.notEqual(rows[0].jobId, rows[3].jobId)
  await db.$client.query(
    `update import_jobs set state='held', reason='missing-pdf' where id=$1`,
    [rows[0].jobId],
  )
  await db.$client.query(
    `with paper as (insert into papers(title) values ('Sample') returning id)
    update import_jobs set state='published',paper_id=paper.id from paper where import_jobs.id=$1`,
    [rows[2].jobId],
  )
  const corrected = 'ref\nPMC123\nPMC456\n10.1234/study\nPMC123'
  await assert.rejects(
    queueCsv(db, corrected.replace('study', 'new'), batchId),
    /active or completed/,
  )
  assert.equal(
    (await db.$client.query("select id from import_jobs where channel='csv'"))
      .rowCount,
    3,
  )
  const [a, b] = await Promise.all([
    queueCsv(db, corrected, batchId),
    queueCsv(db, corrected, batchId),
  ])
  assert.deepEqual(a, b)
  assert.deepEqual(a, await selectCsvBatch(db, batchId))
  assert.notEqual(a.rows[0].jobId, rows[0].jobId)
  assert.equal(a.rows[1].ref, 'PMC456')
  assert.equal(a.rows[2].jobId, rows[2].jobId)
  assert.equal(a.rows[3].jobId, rows[3].jobId)
  assert.equal(
    (await db.$client.query("select id from import_jobs where channel='csv'"))
      .rowCount,
    5,
  )
  const report = curate('report')
  assert.ok(
    report.states.some(
      (row) => row.reason === 'missing-pdf' && row.count === 1,
    ),
  )
  assert.deepEqual(report.batches, [{ batchId, rows: 4 }])
})

test('scheduled searches retain cursors through overlap, provider limits, rollback and lease loss', async (t) => {
  const db = connect(t)
  const { id } = curate('search', 'memory AND PUB_YEAR:1998', '2')
  const claimable = () =>
    db.$client.query(`update saved_searches set next_run=now();
    update provider_limits set available_at=now()`)
  const status = async () => (await selectImportReport(db)).searches[0]
  const refs = async () =>
    (
      await db.$client.query(
        "select normalized_ref from import_jobs where search_id=$1 and channel='schedule' order by normalized_ref",
        [id],
      )
    ).rows.map((row) => row.normalized_ref)
  const requests = []
  const json = (ids, nextCursorMark) =>
    globalThis.Response.json({
      hitCount: 3,
      nextCursorMark,
      resultList: { result: ids.map((pmcid) => ({ pmcid })) },
    })
  const pages = [
    json(['PMC101', 'PMC102'], 'cursor+/='),
    new globalThis.Response(null, {
      status: 429,
      headers: { 'Retry-After': '300' },
    }),
    json(['PMC103', 'PMC104', 'PMC105']),
    json(['PMC102', 'PMC103']),
  ]
  const fetch = t.mock.method(globalThis, 'fetch', async (url) => {
    requests.push(url)
    return pages.shift()
  })
  try {
    await Promise.all([runSearch(db), runSearch(db)])
    assert.equal(requests.length, 1)
    assert.equal(requests[0].searchParams.get('pageSize'), '2')
    assert.match(requests[0].searchParams.get('query'), /PUB_YEAR:1998/)
    assert.deepEqual(await refs(), ['PMC101', 'PMC102'])
    assert.equal((await status()).cursorValue, 'cursor+/=')
    await claimable()
    await runSearch(db)
    await setSearchActive(db, id, false)
    await setSearchActive(db, id, true)
    assert.equal(await claimSearch(db), undefined)
    const paused = await db.$client.query(
      "select available_at > now()+interval '4 minutes' as blocked from provider_limits where provider='europe-pmc'",
    )
    assert.equal(paused.rows[0].blocked, true)
    await claimable()
    await runSearch(db)
    assert.equal((await status()).failures, 2)
    assert.deepEqual(await refs(), ['PMC101', 'PMC102'])
    await claimable()
    const stale = await claimSearch(db)
    await assert.rejects(
      queueSearchPage(db, stale, {
        refs: ['PMC111', 'bad'],
        nextCursor: 'lost',
        hitCount: 4,
      }),
      { name: 'ZodError' },
    )
    assert.equal((await status()).cursorValue, 'cursor+/=')
    assert.deepEqual(await refs(), ['PMC101', 'PMC102'])
    await claimable()
    await runSearch(db)
    await queueSearchPage(db, stale, {
      refs: ['PMC111'],
      nextCursor: 'lost',
      hitCount: 4,
    })
    assert.deepEqual(
      requests.map((url) => url.searchParams.get('cursorMark')),
      ['*', 'cursor+/=', 'cursor+/=', 'cursor+/='],
    )
    assert.deepEqual(await refs(), ['PMC101', 'PMC102', 'PMC103'])
    const result = await status()
    assert.equal(result.failures, 0)
    assert.ok(result.completedAt)
    assert.equal(result.cursorValue, null)
    await setSearchActive(db, id, false)
    assert.equal((await status()).nextRun, null)
  } finally {
    fetch.mock.restore()
  }
})

test('worker feeds resume once, share receipts, and reserve space for public requests', async (t) => {
  const db = connect(t)
  const retired = '076e20ac-a547-4822-acc8-45486db20b5f'
  await db.$client.query(
    "insert into saved_searches(id, provider, query, batch_limit, next_run) values ($1, 'europe-pmc', 'earlier topics', 20, now())",
    [retired],
  )
  await Promise.all([provisionSearches(db), provisionSearches(db)])
  assert.equal(
    (await selectImportReport(db)).searches.find(({ id }) => id === retired)
      .nextRun,
    null,
  )
  const feeds = async () =>
    (await selectImportReport(db)).searches.filter((row) =>
      row.query.includes('TITLE_ABS'),
    )
  const initial = await feeds()
  assert.equal(initial.length, 2)
  assert.ok(initial.some(({ query }) => query.includes('CREATION_DATE')))
  assert.ok(initial.every(({ query }) => query.includes('patients')))
  assert.ok(initial.every(({ batchLimit }) => batchLimit === 20))
  assert.equal(await claimSearch(db), undefined)
  const claim = async () => {
    await db.$client.query('update provider_limits set available_at=now()')
    return claimSearch(db, true)
  }
  const first = await claim()
  const second = await claim()
  assert.notEqual(first.id, second.id)
  const page = { refs: ['PMC989822'], nextCursor: 'page2', hitCount: 100 }
  await Promise.all([
    queueSearchPage(db, first, page),
    queueSearchPage(db, second, page),
  ])
  const matches = await db.$client.query(
    "select id from import_jobs where normalized_ref='PMC989822'",
  )
  assert.equal(matches.rowCount, 1)
  await setSearchActive(db, first.id, false)
  await provisionSearches(db)
  const current = await feeds()
  assert.equal(current.length, 2)
  assert.equal(current.find(({ id }) => id === first.id).nextRun, null)
  assert.ok(current.every(({ cursorValue }) => cursorValue === 'page2'))
  assert.equal(await claim(), undefined)
  await db.$client.query(
    "insert into import_jobs(normalized_ref, channel) select 'PMC' || (500000+i), 'schedule' from generate_series(1,200) i",
  )
  await db.$client.query(
    'update saved_searches set next_run=now() where id=$1',
    [second.id],
  )
  const full = await claim()
  await queueSearchPage(db, full, {
    ...page,
    refs: ['PMC989823'],
    nextCursor: 'page3',
  })
  assert.equal(
    (await feeds()).find(({ id }) => id === second.id).cursorValue,
    'page2',
  )
  assert.equal(
    (
      await db.$client.query(
        "select id from import_jobs where normalized_ref='PMC989823'",
      )
    ).rowCount,
    0,
  )
  await db.$client.query(
    "update import_jobs set state='held' where channel <> 'schedule'",
  )
  await db.$client.query(
    "insert into import_jobs(normalized_ref, channel) values ('PMC989824', 'mcp')",
  )
  assert.equal((await claimImport(db)).ref, 'PMC989824')
})
