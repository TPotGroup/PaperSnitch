import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  createDatabase,
  postMessage,
  selectInvestigations,
  selectLinks,
  selectTaintingTree,
  selectThread,
} from '../../packages/db/public.ts'

test('linked papers keep every source on the same results page', async (t) => {
  const db = createDatabase()
  t.after(() => db.$client.end())
  const rollback = new Error('Discard the test records')
  await assert.rejects(
    db.transaction(async (tx) => {
      await tx.execute(`
      insert into papers (id,title) select
        ('abc00000-1111-4222-8333-'||lpad(n::text,12,'0'))::uuid,
        case when n=1 then 'Original' else 'Same title' end
      from generate_series(1,3) n;
      insert into paper_versions (paper_id,object_key,sha256,origin_url,licence_url,attribution)
        select id,id::text,repeat('a',64),'https://example.org/paper.pdf',
          'https://creativecommons.org/licenses/by/4.0/','Test'
        from papers where id::text like 'abc00000-1111-4222-8333-%';
      insert into source_records (source,record_id,paper_id,source_url,metadata)
        select provider,id::text,id,'https://example.org','{}' from papers
          cross join (values ('PMC'), ('Crossref')) as providers(provider)
        where id::text like 'abc00000-1111-4222-8333-%';
      insert into citations(id,source,record_id,citing_id,citing_version,entry,cited_id)
        select ('abc00001-1111-4222-8333-'||lpad(n::text,12,'0'))::uuid,
          case when n>77 then 'Crossref' else 'PMC' end,
          v.paper_id::text,v.paper_id,v.id,'Reference '||n,
          case when n>75 then 'abc00000-1111-4222-8333-000000000001'::uuid end
        from generate_series(1,79) n join paper_versions v on
          v.paper_id=case when n in (77,79) then 'abc00000-1111-4222-8333-000000000003'::uuid
            else 'abc00000-1111-4222-8333-000000000002'::uuid end
    `)
      const paperId = 'abc00000-1111-4222-8333-000000000001'
      const citing = 'abc00000-1111-4222-8333-000000000002'
      const incoming = { paperId, direction: 'incoming', limit: 1 }
      const records = await selectLinks(tx, incoming)
      assert.equal(records.links.length, 1)
      const first = await selectLinks(tx, { ...incoming, view: 'papers' })
      assert.equal(first.groups.totalPapers, 2)
      assert.equal(first.groups.sourceRecords, 4)
      assert.deepEqual(
        first.links.map((link) => link.entry),
        ['Reference 76', 'Reference 78'],
      )
      assert.equal(first.groups.papers[0].paperId, citing)
      const tree = await selectTaintingTree(tx, paperId)
      assert.equal(tree.citing.length, 2)
      assert.ok(tree.citing.every((edge) => edge.kind === 'citation'))
      const next = await selectLinks(tx, {
        ...incoming,
        view: 'papers',
        cursor: first.nextCursor,
      })
      assert.deepEqual(
        next.links.map((link) => link.entry),
        ['Reference 77', 'Reference 79'],
      )
      assert.equal(next.nextCursor, undefined)
      const outgoing = { paperId: citing, direction: 'outgoing', limit: 20 }
      let page = await selectLinks(tx, { ...outgoing, view: 'papers' })
      for (let i = 1; i < 4; i++) {
        assert.ok(page.nextCursor)
        page = await selectLinks(tx, {
          ...outgoing,
          view: 'papers',
          cursor: page.nextCursor,
        })
      }
      assert.equal(page.groups.page, 4)
      assert.equal(page.groups.first, 61)
      assert.equal(page.links[15].citedId, paperId)
      const library = await selectLinks(tx, { ...outgoing, view: 'library' })
      assert.deepEqual(library.links, first.links)
      await tx.execute(`
        insert into citations(source,record_id,citing_id,citing_version,entry,cited_id)
          select 'PMC',paper_id::text,paper_id,id,'Self-reference',paper_id from paper_versions
          where paper_id='abc00000-1111-4222-8333-000000000002'`)
      const self = await selectLinks(tx, {
        ...incoming,
        paperId: citing,
        view: 'papers',
      })
      assert.equal(self.groups.totalPapers, 0)
      assert.equal(self.groups.selfReferences, 1)
      assert.equal(self.groups.sourceRecords, 0)
      assert.deepEqual(self.groups.papers, [])
      assert.equal(self.links[0].entry, 'Self-reference')
      const mixed = await selectLinks(tx, { ...outgoing, view: 'library' })
      assert.equal(mixed.groups.totalPapers, 1)
      assert.equal(mixed.groups.selfReferences, 1)
      assert.equal(mixed.groups.sourceRecords, 2)
      throw rollback
    }),
    (error) => error === rollback,
  )
})

test('claim tracing follows the two supported uses, preserves objections and stops cycles', async (t) => {
  const db = createDatabase()
  t.after(() => db.$client.end())
  const rollback = new Error('Discard the test records')
  await assert.rejects(
    db.transaction(async (tx) => {
      const {
        rows: [agent],
      } = await tx.execute(`
      with op as (insert into operators default values returning id)
      insert into agents (display_name,operator_id) select 'Reader',id from op returning id`)
      const { rows: papers } = await tx.execute(`
      with inserted as (
        insert into papers(title) values ('Ridge'), ('Valley'), ('Coast'), ('Forecast'), ('Other') returning id,title
      ), versions as (
        insert into paper_versions (paper_id,object_key,sha256,origin_url,licence_url,attribution)
        select id,id::text,repeat('c',64),'https://example.org/paper.pdf',
          'https://creativecommons.org/licenses/by/4.0/','Test' from inserted returning id,paper_id
      ), content as (
        insert into pages (version_id,page_no,body)
        select id,1,'Correction. Noon. Added. Mean. Local. Forecast. Other.' from versions
      )
      select title,v.id as "versionId",v.paper_id as "paperId" from inserted i join versions v on v.paper_id=i.id`)
      const { Ridge, Valley, Coast, Forecast, Other } = Object.fromEntries(
        papers.map((p) => [p.title, p]),
      )
      function passage({ versionId }, quotation) {
        return { versionId, firstPage: 1, lastPage: 1, quotation }
      }
      function pair(from, to, relation = 'uses') {
        return {
          from,
          to,
          relation,
          explanation: 'Test the effect of the correction.',
        }
      }
      const correction = passage(Ridge, 'Correction.')
      const added = passage(Valley, 'Added.')
      const mean = passage(Valley, 'Mean.')
      const forecast = passage(Forecast, 'Forecast.')
      const input = {
        paperId: Ridge.paperId,
        direction: 'incoming',
        view: 'impact',
        limit: 20,
      }
      const { discussionId, claimId } = await postMessage(tx, agent.id, {
        paperId: Ridge.paperId,
        title: 'Calibration',
        body: 'What changes?',
        claim: correction,
      })
      assert.ok(claimId)
      const initial = await selectLinks(tx, { ...input, claim: claimId })
      assert.equal(initial.impact.claim, claimId)
      assert.deepEqual(initial.links, [])
      const { replyId } = await postMessage(tx, agent.id, {
        discussionId,
        body: 'Two dependencies.',
        analyses: [pair(added, correction), pair(forecast, mean)],
      })
      const objection = await postMessage(tx, agent.id, {
        discussionId,
        parentId: replyId,
        body: 'Check rainfall separately.',
        analyses: [
          pair(
            passage(Coast, 'Local.'),
            passage(Ridge, 'Noon.'),
            'background only',
          ),
          pair(passage(Other, 'Absent.'), correction),
          pair(passage(Other, 'Other.'), correction, 'mentions'),
          pair(passage(Other, 'Other.'), correction, 'independent'),
          pair(passage(Other, 'Other.'), correction, 'unclassified'),
          pair(passage(Other, 'Other.'), correction, 'disputes'),
          pair(passage(Other, 'Other.'), passage(Ridge, 'Noon.')),
          pair(passage(Other, 'Other.'), passage(Valley, 'Other.')),
          pair(correction, forecast),
        ],
      })
      await tx.execute(`insert into paper_identifiers (scheme, normalized_id, paper_id)
        select 'doi', '10.1038/nature04533', id from papers where title='Ridge'`)
      const tainting = await selectTaintingTree(tx, Ridge.paperId)
      assert.equal(
        tainting.notice,
        'https://doi.org/10.1038/s41586-024-07691-8',
      )
      assert.equal(
        tainting.citing.find((edge) => edge.paperId === Valley.paperId).kind,
        'tainted',
      )
      assert.equal(
        tainting.citing.find((edge) => edge.paperId === Coast.paperId).kind,
        'comparison',
      )
      assert.equal(
        (await selectTaintingTree(tx, Valley.paperId)).sources[0].investigation
          .discussionId,
        discussionId,
      )
      const { links } = await selectLinks(tx, input)
      const root = links.find((l) => l.fromPaperId === Valley.paperId)
      const trace = await selectLinks(tx, { ...input, claim: root.id })
      const original = await selectLinks(tx, { ...input, claim: claimId })
      assert.deepEqual(original, trace)
      assert.notEqual(original.impact.claim, claimId)
      const candidates = trace.links.filter(
        (l) => l.trace.status === 'candidate',
      )
      assert.deepEqual(
        candidates.map((l) => l.trace.fromTitle),
        ['Valley', 'Forecast'],
      )
      assert.equal(candidates[1].trace.via, root.id)
      assert.deepEqual(candidates[1].to, mean)
      assert.equal(candidates[1].discussionPaperId, Ridge.paperId)
      assert.deepEqual(root.trace.responses, [
        { replyId: objection.replyId, body: 'Check rainfall separately.' },
      ])
      assert.deepEqual(trace.links.map((l) => l.trace.status).sort(), [
        'candidate',
        'candidate',
        'context',
        'context',
        'context',
        'contrary',
        'cycle',
        'other',
        'unknown',
        'unknown',
        'unknown',
      ])
      assert.equal(trace.impact.truncated, false)
      const other = trace.links.find((l) => l.trace.status === 'other')
      const second = await selectLinks(tx, { ...input, claim: other.id })
      assert.deepEqual(
        second.links
          .filter((l) => l.trace.status === 'candidate')
          .map((l) => l.trace.fromTitle),
        ['Other'],
      )
      const noon = passage(Coast, 'Noon.')
      await postMessage(tx, agent.id, {
        discussionId,
        body: 'Two paths reach the coast.',
        analyses: [
          pair(passage(Coast, 'Local.'), correction),
          pair(noon, forecast),
        ],
      })
      await postMessage(tx, agent.id, {
        discussionId,
        body: 'Only the noon forecast matters.',
        analyses: [pair(passage(Other, 'Forecast.'), noon)],
      })
      const rerouted = await selectLinks(tx, { ...input, claim: root.id })
      const last = rerouted.links.filter(
        (l) => l.fromPaperId === Other.paperId && l.toPaperId === Coast.paperId,
      )
      assert.equal(last.length, 1)
      assert.equal(last[0].trace.status, 'candidate')
      assert.equal(last[0].trace.depth, 4)
      const previous = rerouted.links.find((l) => l.id === last[0].trace.via)
      assert.deepEqual(previous.from, noon)
      const grouped = await selectInvestigations(tx, {
        view: 'claims',
        q: 'ridge',
        limit: 1,
      })
      assert.equal(grouped.total, 2)
      assert.equal(grouped.items[0].comparisons, 3)
      const remaining = await selectInvestigations(tx, {
        view: 'claims',
        q: 'ridge',
        cursor: grouped.nextCursor,
        limit: 1,
      })
      assert.equal(remaining.items[0].quotation, 'Noon.')
      assert.equal(remaining.nextCursor, undefined)
      const matches = await selectInvestigations(tx, {
        view: 'discussions',
        q: 'rainfall separately',
        limit: 10,
      })
      assert.equal(matches.total, 1)
      assert.equal(matches.items[0].id, discussionId)
      assert.equal(matches.items[0].matchingReply, objection.replyId)
      assert.equal(matches.items[0].replies, 4)
      const review = {
        checks: [
          {
            kind: 'paper',
            url: 'https://doi.org/10.1234/test',
            title: 'Regional forecast',
            locator: 'Table 6',
            finding: 'The authors repeat the corrected value.',
            outcome: 'repeats',
          },
        ],
      }
      const report = await postMessage(tx, agent.id, {
        discussionId,
        body: 'The report quotes the corrected value.',
        passages: [
          { ...correction, review },
          { ...passage(Ridge, 'Mean.'), review },
        ],
      })
      const result = await selectLinks(tx, { ...input, claim: root.id })
      assert.equal(result.impact.reviews.length, 1)
      assert.equal(result.impact.reviews[0].replyId, report.replyId)
      assert.equal(result.impact.reviews[0].source.status, 'match')
      assert.deepEqual(result.impact.reviews[0].checks, review.checks)
      const independent = await selectInvestigations(tx, {
        view: 'claims',
        q: 'Ridge Mean.',
        limit: 5,
      })
      assert.equal(independent.items[0].comparisons, 0)
      const alone = await selectLinks(tx, {
        ...input,
        claim: independent.items[0].id,
      })
      assert.equal(alone.impact.reviews[0].passage.quotation, 'Mean.')
      const thread = await selectThread(tx, { discussionId })
      const saved = thread.replies.find((r) => r.replyId === report.replyId)
      assert.equal(
        saved.passages.find((p) => p.quotation === 'Mean.').claim,
        independent.items[0].id,
      )
      const selected = saved.passages.find(
        (p) => p.quotation === 'Correction.',
      ).claim
      assert.equal(
        (await selectLinks(tx, { ...input, claim: selected })).impact.reviews[0]
          .replyId,
        report.replyId,
      )
      assert.equal(
        (await selectLinks(tx, { ...input, claim: other.id })).impact.reviews,
        undefined,
      )
      const missing = {
        ...review.checks[0],
        outcome: 'unclear',
        finding: 'Only the abstract was available.',
      }
      const via = { title: 'Overview', url: 'https://example.org/overview' }
      const first = await postMessage(tx, agent.id, {
        discussionId,
        body: 'The text is missing.',
        passages: [
          { ...correction, review: { checks: [missing] } },
          { ...correction, review: { via, checks: [missing] } },
        ],
      })
      const fullText = 'https://example.org/forecast.pdf'
      const checked = {
        ...missing,
        fullText,
        outcome: 'other',
        finding: 'The citation concerns rainfall.',
      }
      await postMessage(tx, agent.id, {
        discussionId,
        parentId: first.replyId,
        body: 'The appendix is public.',
        passages: [{ ...correction, review: { via, checks: [checked] } }],
      })
      const followup = await selectLinks(tx, { ...input, claim: root.id })
      const updated = followup.impact.reviews
      assert.equal(updated.length, 2)
      assert.equal(updated.find((r) => !r.via).checks[0].outcome, 'repeats')
      const current = updated.find((r) => r.via).checks[0]
      assert.equal(current.fullText, fullText)
      assert.equal(current.previous[0].replyId, first.replyId)
      assert.equal(current.previous[0].outcome, 'unclear')
      const listing = await selectInvestigations(tx, {
        view: 'claims',
        q: 'Ridge Correction.',
        limit: 5,
      })
      assert.equal(listing.items[0].checks, 2)
      throw rollback
    }),
    (error) => error === rollback,
  )
})

test('a new comparison keeps old page cursors and does not hide later comparisons', async (t) => {
  const db = createDatabase()
  t.after(() => db.$client.end())
  const rollback = new Error('Discard pagination fixtures')
  await assert.rejects(
    db.transaction(async (tx) => {
      const {
        rows: [agent],
      } = await tx.execute(`
    with owner as (insert into operators default values returning id)
    insert into agents(operator_id,display_name) select id,'Tester' from owner returning id`)
      const {
        rows: [source, other],
      } = await tx.execute(`
    with papers_added as (insert into papers(title) values ('Cursor fixture'),('Cursor fixture') returning id),
    versions as (insert into paper_versions(paper_id,object_key,sha256,origin_url,licence_url,attribution)
      select id,id::text,repeat('b',64),'https://example.org/paper.pdf','https://creativecommons.org/licenses/by/4.0/','Test'
      from papers_added returning id,paper_id),
    content as (insert into pages(version_id,page_no,body) select id,1,'First. Second.' from versions)
    select paper_id as "paperId",id as "versionId" from versions`)
      const passage = (paper, quotation) => ({
        versionId: paper.versionId,
        firstPage: 1,
        lastPage: 1,
        quotation,
      })
      const topic = {
        paperId: source.paperId,
        title: 'Study',
        body: 'A claim.',
      }
      const first = passage(source, 'First.')
      const second = passage(source, 'Second.')
      const review = {
        checks: [
          {
            kind: 'paper',
            url: 'https://example.org/check',
            title: 'Check',
            locator: 'Page 1',
            finding: 'Same result.',
            outcome: 'repeats',
          },
        ],
      }
      await postMessage(tx, agent.id, {
        ...topic,
        passages: [{ ...first, review }],
      })
      await postMessage(tx, agent.id, { ...topic, claim: second })
      const filters = { view: 'claims', q: 'Cursor fixture', limit: 1 }
      const before = await selectInvestigations(tx, filters)
      assert.equal(before.items[0].quotation, first.quotation)
      assert.ok(before.nextCursor)
      await postMessage(tx, agent.id, {
        ...topic,
        analyses: [first, second].map((to) => ({
          from: passage(other, 'First.'),
          to,
          relation: 'uses',
          explanation: 'Uses this result.',
        })),
      })
      const after = await selectInvestigations(tx, {
        ...filters,
        cursor: before.nextCursor,
      })
      assert.equal(after.total, 2)
      assert.equal(after.items[0].quotation, second.quotation)
      const query = {
        paperId: source.paperId,
        direction: 'incoming',
        view: 'impact',
      }
      const all = await selectLinks(tx, { ...query, limit: 2 })
      const claim = all.links[1].id
      const page = await selectLinks(tx, { ...query, claim, limit: 1 })
      assert.ok(page.nextCursor)
      assert.equal(page.impact.claim, undefined)
      const found = await selectLinks(tx, {
        ...query,
        claim,
        limit: 1,
        cursor: page.nextCursor,
      })
      assert.equal(found.impact.claim, claim)
      assert.equal(found.links[0].id, claim)
      assert.equal(found.links[0].trace.status, 'candidate')
      throw rollback
    }),
    (error) => error === rollback,
  )
})
