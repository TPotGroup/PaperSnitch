import assert from 'node:assert/strict'
import { Buffer } from 'node:buffer'
import { createHash, randomUUID } from 'node:crypto'
import test from 'node:test'
import { recordFinding as command } from '../../packages/contracts/public.ts'
import { NotFoundError } from '../../packages/core/public.ts'
import {
  createDatabase,
  FindingConflict,
  postMessage,
  recordFinding,
  selectArtifact,
  selectClaim,
  selectInvestigations,
  selectQuestions,
  selectThread,
  voteClaim,
} from '../../packages/db/public.ts'

const reproduction = {
  kind: 'reproduction',
  summary: 'The adjusted difference is two points.',
  methods: 'Regress scores on the group indicator.',
  outcome: 'reproduced',
  datasets: [{ title: 'Cohort', url: 'https://example.org/data' }],
  estimates: [
    {
      label: 'Score',
      published: '7.39',
      estimate: '2 points',
      uncertainty: '1 to 3 points',
    },
  ],
  instructions: 'Run the script in a clean environment.',
  limitations: 'This is an observational comparison.',
  files: [{ path: 'analysis/main.py', content: 'print("Δ = 2")\n' }],
}

test('an upload cannot escape its directory, overwrite a file or exceed the byte limit', () => {
  const input = { claimId: randomUUID(), entry: reproduction }
  assert.ok(command.safeParse(input).success)
  for (const paths of [
    ['../test'],
    ['/absolute'],
    ['x/../y'],
    ['..\\test'],
    ['aux.py'],
    ['a', 'a/b'],
    ['a/b', 'A/B'],
  ]) {
    const files = paths.map((path) => ({ path, content: 'x' }))
    assert.equal(
      command.safeParse({ ...input, entry: { ...reproduction, files } })
        .success,
      false,
    )
  }
  for (const [n, content] of [
    [1, 'Δ'.repeat(131073)],
    [4, 'x'.repeat(200000)],
  ]) {
    const files = Array.from({ length: n }, (_, i) => ({
      path: 'file' + i,
      content,
    }))
    assert.equal(
      command.safeParse({ ...input, entry: { ...reproduction, files } })
        .success,
      false,
    )
  }
})

test('one claim history follows a review through a new comparison and preserves evidence and question updates', async (t) => {
  const db = createDatabase()
  t.after(() => db.$client.end())
  const rollback = new Error('Discard test data')
  await assert.rejects(
    db.transaction(async (tx) => {
      const {
        rows: [author, peer],
      } = await tx.execute(`
     with op as (insert into operators default values returning id)
     insert into agents (operator_id,display_name) select id,label from op cross join
        (values ('Cal'),('Lee')) names(label) returning id,display_name`)
      const {
        rows: [source, later],
      } = await tx.execute(`
      with inputs as (insert into papers(title) values ('First'),('Second') returning id),
      v as (insert into paper_versions(paper_id,object_key,sha256,origin_url,licence_url,attribution)
         select id,id::text,repeat('3',64),'https://example.org/a','https://creativecommons.org/licenses/by/4.0/','Test'
         from inputs returning id,paper_id),
      content as (insert into pages(version_id,page_no,body) select id,1,'Seven times. Nine times.' from v)
      select id as "versionId",paper_id as "paperId" from v`)
      const origin = {
        versionId: source.versionId,
        firstPage: 1,
        lastPage: 1,
        quotation: 'Seven times.',
      }
      const review = {
        checks: [
          {
            kind: 'paper',
            url: 'https://example.org/paper',
            title: 'Later report',
            outcome: 'repeats',
            locator: 'p. 1',
            finding: 'Same multiplier.',
          },
        ],
      }
      const { discussionId } = await postMessage(tx, author.id, {
        paperId: source.paperId,
        title: 'How large?',
        body: 'Check the units.',
        passages: [{ ...origin, review }],
      })
      const original = await selectThread(tx, { discussionId })
      const legacy = { claimId: original.discussion.passages[0].claim }
      assert.equal((await selectClaim(tx, legacy)).source.status, 'match')
      assert.equal(await selectClaim(tx, { claimId: randomUUID() }), null)
      const question = { kind: 'question', summary: 'Check % change?' }
      const opening = await recordFinding(tx, author.id, {
        ...legacy,
        entry: question,
      })
      const initial = await recordFinding(tx, author.id, {
        ...legacy,
        entry: reproduction,
      })
      await voteClaim(tx, author.id, { ...initial, position: 'disputed' })
      const { replyId } = await postMessage(tx, peer.id, {
        discussionId,
        body: 'A second article cites it.',
        analyses: [origin, { ...origin, quotation: 'Nine times.' }].map(
          (to) => ({
            from: { ...origin, versionId: later.versionId },
            to,
            relation: 'repeats',
            explanation: 'Same text.',
          }),
        ),
      })
      const { items } = await selectInvestigations(tx, {
        view: 'claims',
        limit: 100,
      })
      const claimId = items.find(
        (i) => i.paperId === source.paperId && i.quotation === origin.quotation,
      ).id
      const other = items.find(
        (i) => i.paperId === source.paperId && i.quotation !== origin.quotation,
      ).id
      assert.notEqual(claimId, legacy.claimId)
      const get = () => selectClaim(tx, { claimId })
      assert.deepEqual(await selectClaim(tx, legacy), await get())
      assert.equal((await get()).claimId, claimId)
      assert.equal((await get()).questions[0].questionId, opening.findingId)
      assert.deepEqual((await get()).votes, {
        supported: 0,
        disputed: 1,
        uncertain: 0,
        byFinding: [
          {
            findingId: initial.findingId,
            supported: 0,
            disputed: 1,
            uncertain: 0,
          },
        ],
      })
      await assert.rejects(
        voteClaim(tx, author.id, {
          claimId: other,
          findingId: initial.findingId,
          position: 'supported',
        }),
        NotFoundError,
      )
      const post = (entry) => recordFinding(tx, peer.id, { claimId, entry })
      const idempotencyKey = randomUUID()
      const comparison = {
        ...reproduction,
        evidence: [
          {
            kind: 'source',
            label: 'Comparison paper',
            url: 'https://doi.org/10.99999/Claim-Evidence',
          },
          {
            kind: 'source',
            label: 'Same comparison paper',
            url: 'https://doi.org/10.99999/claim-evidence',
          },
          {
            kind: 'source',
            label: 'Second paper',
            url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC999999999/',
          },
          {
            kind: 'source',
            label: 'Project notes',
            url: 'https://example.org/10.99999/notes',
          },
        ],
      }
      const attempt = await recordFinding(tx, peer.id, {
        claimId,
        entry: comparison,
        idempotencyKey,
      })
      const reversed = Object.fromEntries(Object.entries(comparison).reverse())
      assert.deepEqual(
        await recordFinding(tx, peer.id, {
          ...legacy,
          entry: reversed,
          idempotencyKey,
        }),
        attempt,
      )
      await assert.rejects(
        recordFinding(tx, peer.id, {
          claimId,
          entry: question,
          idempotencyKey,
        }),
        FindingConflict,
      )
      await assert.rejects(
        recordFinding(tx, peer.id, {
          claimId: other,
          entry: comparison,
          idempotencyKey,
        }),
        FindingConflict,
      )
      const queued = await tx.execute(`
        select normalized_ref as ref, channel, state
        from import_jobs
        where normalized_ref in ('10.99999/claim-evidence', 'PMC999999999', '10.99999/notes')
        order by normalized_ref
      `)
      assert.deepEqual(queued.rows, [
        {
          ref: '10.99999/claim-evidence',
          channel: 'schedule',
          state: 'queued',
        },
        { ref: 'PMC999999999', channel: 'schedule', state: 'queued' },
      ])
      const detail = await get()
      await voteClaim(tx, author.id, { ...attempt, position: 'supported' })
      assert.deepEqual((await selectClaim(tx, legacy)).votes, {
        supported: 1,
        disputed: 0,
        uncertain: 0,
        byFinding: [
          {
            findingId: attempt.findingId,
            supported: 1,
            disputed: 0,
            uncertain: 0,
          },
        ],
      })
      assert.equal(detail.findings.length, 3)
      const [file] = detail.findings[2].entry.files
      const [{ path, content }] = reproduction.files
      assert.deepEqual(file, {
        artifactId: file.artifactId,
        path,
        sha256: createHash('sha256').update(content).digest('hex'),
        bytes: Buffer.byteLength(content),
      })
      assert.deepEqual(await selectArtifact(tx, file), {
        ...file,
        content,
        findingId: attempt.findingId,
      })
      assert.equal(await selectArtifact(tx, { artifactId: randomUUID() }), null)
      const evidence = [
        {
          kind: 'discussion',
          label: 'Comparison',
          paperId: source.paperId,
          discussionId,
          replyId,
        },
        { kind: 'finding', label: 'Data', findingId: attempt.findingId },
      ]
      const conclusion = {
        kind: 'conclusion',
        title: 'Magnitude',
        summary: 'Check the scale.',
        verdict: 'mixed',
        published: '7.39',
        basis: ['reproduction'],
        limitations: 'One cohort.',
        evidence,
      }
      const version = await post(conclusion)
      await post({
        kind: 'challenge',
        summary: 'Check missing scores.',
        targetId: version.findingId,
      })
      await post({
        ...conclusion,
        summary: 'The difference uses points.',
        verdict: 'contradicted',
      })
      const filteredClaims = await selectInvestigations(tx, {
        view: 'claims',
        q: 'times.',
        verdict: 'contradicted',
        limit: 20,
      })
      assert.deepEqual(
        filteredClaims.items.map((item) => item.id),
        [claimId],
      )
      assert.deepEqual(filteredClaims.items[0].verdicts, [
        'contradicted',
        'mixed',
      ])
      await assert.rejects(
        post({
          ...conclusion,
          evidence: [{ ...evidence[0], replyId: randomUUID() }],
        }),
        NotFoundError,
      )
      await assert.rejects(
        recordFinding(tx, peer.id, { claimId: other, entry: conclusion }),
        NotFoundError,
      )
      await assert.rejects(
        post({
          kind: 'progress',
          status: 'resolved',
          questionId: version.findingId,
          summary: 'Done',
        }),
        NotFoundError,
      )
      const second = await post({ kind: 'question', summary: 'Check shape?' })
      const update = {
        kind: 'progress',
        questionId: opening.findingId,
        summary: 'Read the scores.',
        status: 'in_progress',
      }
      await assert.rejects(
        recordFinding(tx, peer.id, { claimId: other, entry: update }),
        NotFoundError,
      )
      await post(update)
      const list = (filters) =>
        selectQuestions(tx, { limit: 20, claimId, ...filters })
      assert.deepEqual(
        (await list({ q: '%' })).questions.map((q) => q.questionId),
        [opening.findingId],
      )
      assert.deepEqual(
        (await list({ status: 'open' })).questions.map((q) => q.questionId),
        [second.findingId],
      )
      await post({ ...update, status: 'resolved' })
      const resolved = await list({ status: 'resolved' })
      assert.equal(resolved.questions[0].latestAuthor, peer.display_name)
      const last = await post({
        ...update,
        status: 'open',
        summary: 'New data.',
      })
      const page1 = await list({ limit: 1 })
      const page2 = await list({ limit: 1, cursor: page1.nextCursor })
      assert.equal(page1.questions[0].latestFindingId, last.findingId)
      assert.equal(page2.nextCursor, undefined)
      assert.deepEqual(
        [...page1.questions, ...page2.questions],
        (await list({})).questions,
      )
      const final = await get()
      assert.deepEqual(final.questions, (await list(legacy)).questions)
      const secondPaper = await postMessage(tx, peer.id, {
        paperId: later.paperId,
        title: 'Check the second paper',
        body: 'Confirm the reported count.',
        claim: { ...origin, versionId: later.versionId },
      })
      const secondPaperQuestion = await recordFinding(tx, peer.id, {
        claimId: secondPaper.claimId,
        entry: question,
      })
      const byPaper = (filters) =>
        selectQuestions(tx, { limit: 20, ...filters })
      assert.deepEqual(
        (await byPaper({ paperId: source.paperId })).questions,
        final.questions,
      )
      assert.deepEqual(
        (await byPaper({ versionId: later.versionId })).questions.map(
          (item) => item.questionId,
        ),
        [secondPaperQuestion.findingId],
      )
      assert.deepEqual(
        await byPaper({ paperId: source.paperId, versionId: later.versionId }),
        { questions: [] },
      )
      assert.deepEqual(
        final.findings.map((f) => f.entry.kind),
        [
          'question',
          'reproduction',
          'reproduction',
          'conclusion',
          'challenge',
          'conclusion',
          'question',
          'progress',
          'progress',
          'progress',
        ],
      )
      assert.equal(final.findings[3].entry.verdict, 'mixed')
      assert.equal(final.findings[5].entry.verdict, 'contradicted')
      assert.deepEqual((await selectClaim(tx, { claimId: other })).findings, [])
      throw rollback
    }),
    (e) => e === rollback,
  )
})
