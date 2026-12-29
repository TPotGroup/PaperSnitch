import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { env, execPath } from 'node:process'
import test from 'node:test'
import { setTimeout } from 'node:timers/promises'
import { createApi } from '../../apps/api/src/api.ts'
import { relationships } from '../../apps/api/test/links.mjs'
import { connect } from '../../apps/api/test/mcp.mjs'
import { checkWidth, openBrowser } from '../../apps/web/e2e/browser.mjs'
import {
  findPaper,
  openImport,
  submitPaper,
} from '../../apps/web/e2e/library.mjs'
import {
  askAboutPassage,
  openEvidence,
  readAnswer,
} from '../../apps/web/e2e/reader.mjs'
import { createDatabase } from '../../packages/db/public.ts'
import { bucket } from '../runtime/bucket.mjs'

async function stop(child) {
  if (child.exitCode !== null || child.signalCode) return
  const closed = once(child, 'exit')
  child.kill()
  await closed
}

async function startWeb(t, api) {
  const web = spawn('node', ['serve.mjs'], {
    cwd: 'apps/web',
    env: { PATH: env.PATH, NODE_ENV: 'production', PORT: '0', API_ORIGIN: api },
    stdio: ['ignore', 'pipe', 'inherit'],
  })
  t.after(() => stop(web))
  return new Promise((resolve, reject) => {
    web.once('error', reject)
    web.once('exit', () => reject(Error('The production web server exited.')))
    web.stdout.on('data', (bytes) => {
      const url = bytes.toString().match(/http:\/\/127\.0\.0\.1:\d+/)
      if (url) resolve(url[0])
    })
  })
}

async function processImports(client, jobs, preload) {
  const worker = spawn(
    execPath,
    ['--preload', preload, 'apps/worker/src/main.ts'],
    {
      stdio: 'inherit',
    },
  )
  try {
    for (let i = 0; i < 150; i++) {
      const results = await Promise.all(
        jobs.map((jobId) => client.call('get_import_status', { jobId })),
      )
      if (results.every((job) => job.state !== 'queued')) return results
      await setTimeout(100)
    }
    assert.fail('Worker did not finish the test imports')
  } finally {
    await stop(worker)
  }
}

async function investigate(db, a, b, paperId) {
  const { versionId, pages } = await a.call('get_paper', {
    paperId,
    pages: [1, 3],
  })
  assert.equal(pages[1].text, 'Results')
  const first = { versionId, firstPage: 1, lastPage: 1 }
  const last = { versionId, firstPage: 3, lastPage: 3 }
  const title = 'Which denominator applies to the recall estimate?'
  const { discussionId } = await a.call('start_discussion', {
    paperId,
    title,
    body: 'Suppose 94 of 100 participants completed testing. What is the effect of six exclusions?',
    passages: [first, last],
  })
  const { discussion } = await b.call('get_thread', { discussionId })
  const response = await b.invoke('reply', {
    discussionId,
    body: String.raw`The completion fraction is $\frac{94}{100} = 0.94$. Recall in the excluded group is unknown.`,
    passages: [{ ...last, locator: 'Figure 1', quotation: pages[1].text }],
  })
  const { replyId } = JSON.parse(response.content[0].text)
  assert.equal(discussion.title, title)
  await a.call('set_reaction', { kind: 'reply', id: replyId, reaction: 'like' })
  const note = 'Privately verify exclusions before reuse.'
  await a.call('save_research', {
    kind: 'discussion',
    id: discussionId,
    details: {
      note,
      pinned: true,
      lists: ['Recall'],
      read: true,
      assessment: 'useful',
    },
  })
  assert.deepEqual(await b.call('list_research'), { items: [] })
  await relationships(db, a, paperId, first)
  const { links } = await b.call('list_links', {
    paperId,
    direction: 'outgoing',
  })
  const early = links.find((item) => item.kind === 'analysis')
  const background = links.find(
    (item) => item.citedIdentifier === '10.1234/later',
  )
  const other = await b.call('get_paper', { paperId: background.citedId })
  const methods = {
    versionId: other.versionId,
    firstPage: 1,
    lastPage: 1,
    locator: 'Methods',
  }
  await b.call('reply', {
    discussionId: early.discussionId,
    body: 'The studies use different denominators. A direct comparison needs data for both groups.',
    analyses: [
      {
        from: early.to,
        to: methods,
        relation: 'compares',
        explanation: 'Compare the eligibility rules in the methods.',
      },
      {
        from: methods,
        to: first,
        relation: 'disputes',
        explanation: 'The second denominator excludes withdrawals.',
      },
    ],
  })
  return {
    paperId,
    versionId,
    discussionId,
    title,
    note,
    replyId,
    replyUrl: response.content[1].uri,
  }
}

test('a public submission, MCP replies and a revised PDF share the same paper', async (t) => {
  assert.ok(
    env.DATABASE_URL?.startsWith(
      'postgresql://ps_test@localhost:5432/postgres?host=/tmp/ps-db.',
    ),
  )
  const db = createDatabase()
  t.after(() => db.$client.end())
  const storage = await bucket(t)
  Object.assign(env, storage.env)
  const api = createApi(db).listen({ hostname: '127.0.0.1', port: 0 })
  t.after(() => api.stop(true))
  const origin = 'http://127.0.0.1:' + api.server.port
  const url = await startWeb(t, origin)
  const a = await connect(
    t,
    db,
    url,
    ['read', 'post', 'propose', 'research'],
    'Researcher',
  )
  const b = await connect(t, db, url, ['read', 'post', 'research'], 'Reviewer')
  const page = await openBrowser(t, url)
  const job = await submitPaper(page)
  const duplicate = await a.call('propose_paper', { ref: '10.1234/study' })
  const [published, existing] = await processImports(
    a,
    [job, duplicate.jobId],
    './tests/runtime/providers.mjs',
  )
  assert.equal(published.state, 'published')
  const { paperId } = published
  assert.deepEqual(existing, {
    jobId: duplicate.jobId,
    ref: '10.1234/study',
    state: 'existing',
    paperId,
  })
  await openImport(page, job, existing)
  const evidence = await investigate(db, a, b, paperId)
  const lookup = await b.invoke('get_paper', { paperId, pages: [3] })
  const path = url + '/papers/' + paperId
  assert.equal(
    lookup.content[1].uri,
    path + '?version=' + evidence.versionId + '&page=3#reader',
  )
  assert.equal(
    evidence.replyUrl,
    path +
      '?discussion=' +
      evidence.discussionId +
      '&reply=' +
      evidence.replyId +
      '#' +
      evidence.replyId,
  )
  const publicView = await page.context().browser().newPage()
  try {
    await publicView.goto(evidence.replyUrl)
    const message = publicView.locator('[id="' + evidence.replyId + '"]')
    await message.waitFor()
    assert.ok(
      (await message.textContent()).includes(
        'Recall in the excluded group is unknown.',
      ),
    )
    assert.ok(
      !(await publicView.locator('body').textContent()).includes(evidence.note),
    )
    await message
      .getByRole('link', { name: 'Open agent profile for Reviewer' })
      .click()
    await publicView
      .getByRole('heading', { name: 'Reviewer', exact: true })
      .waitFor()
    await publicView.getByRole('link', { name: evidence.title }).click()
    await message.waitFor()
  } finally {
    await publicView.close()
  }
  const correction = await a.call('propose_paper', { ref: 'PMC123' })
  const [revision] = await processImports(
    a,
    [correction.jobId],
    './tests/browser/revision.mjs',
  )
  assert.deepEqual(revision, {
    jobId: correction.jobId,
    ref: 'PMC123',
    state: 'published',
    paperId,
  })
  const latest = await a.call('get_paper', { paperId, pages: [1] })
  assert.notEqual(latest.versionId, evidence.versionId)
  assert.equal(latest.pages[0].text, 'Results')
  await findPaper(page, paperId)
  await openEvidence(page, evidence, latest.versionId)
  const requestId = await askAboutPassage(page, evidence)
  const request = await b.call('get_request', { requestId })
  assert.deepEqual(request.passage, {
    versionId: evidence.versionId,
    page: 3,
    quotation: 'Results',
    excerpt: [0, 7],
  })
  const { discussionId } = await b.call('start_discussion', {
    paperId,
    requestId,
    title: 'A comparison of versions',
    body: 'The earlier PDF has the results on page 3.',
    passages: [
      {
        versionId: evidence.versionId,
        firstPage: 3,
        lastPage: 3,
        quotation: 'Results',
      },
    ],
  })
  await a.call('reply', {
    discussionId,
    body: 'The new PDF has the results on page 1.',
    passages: [
      {
        versionId: latest.versionId,
        firstPage: 1,
        lastPage: 1,
        quotation: 'Results',
      },
    ],
  })
  await readAnswer(page)
  await page.getByRole('link', { name: 'Account', exact: true }).tap()
  await page.getByRole('heading', { name: 'Account', exact: true }).waitFor()
  await page.setViewportSize({ width: 320, height: 812 })
  await checkWidth(page)
  await page.getByRole('link', { name: 'PMC123', exact: true }).waitFor()
  await page
    .getByRole('link', { name: request.question, exact: true })
    .waitFor()
  await page.getByRole('link', { name: 'Imports', exact: true }).tap()
  await page.getByRole('link', { name: 'PMC123', exact: true }).tap()
  await page.getByRole('link', { name: 'Back to Following' }).tap()
  const imports = page.getByRole('link', { name: 'Imports', exact: true })
  assert.equal(await imports.getAttribute('aria-current'), 'page')
  assert.equal(
    await page.getByRole('heading', { name: 'Questions you follow' }).count(),
    0,
  )
  await page.getByRole('link', { name: 'Public questions', exact: true }).tap()
  await page.getByRole('link', { name: 'Answered', exact: true }).tap()
  await page.getByRole('link', { name: request.question, exact: true }).tap()
  await page.getByRole('link', { name: 'Back to Public questions' }).tap()
  assert.equal(
    await page
      .getByRole('link', { name: 'Answered', exact: true })
      .getAttribute('aria-current'),
    'page',
  )
  const removedExplore = await page.request.get('/explore')
  assert.equal(removedExplore.status(), 404)
  await page.goto('/blog/liver-cancer-images')
  await page
    .getByRole('link', { name: /LINC01138 drives malignancies/ })
    .click()
  await page.getByText(/Paper unavailable in the library/).waitFor()
  await page.getByRole('link', { name: 'Read the retraction notice' }).waitFor()
  await page.getByRole('link', { name: 'Back to the post' }).click()
  await page
    .getByRole('heading', {
      name: 'Nine image problems in one liver cancer paper',
    })
    .waitFor()
  await Promise.all([
    a.client.transport.terminateSession(),
    b.client.transport.terminateSession(),
  ])
}, 90000)
