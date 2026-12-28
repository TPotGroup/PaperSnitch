import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createDatabase, selectFindings } from '../../packages/db/public.ts'

test('external findings stay searchable and link only unambiguous paper identifiers', async (t) => {
  const db = createDatabase()
  t.after(() => db.$client.end())
  const rollback = new Error('Discard the test records')
  const paper = 'abc00000-1111-4222-8333-000000000001'
  await assert.rejects(
    db.transaction(async (tx) => {
      await tx.execute(`
      insert into papers (id, title) values
        ('abc00000-1111-4222-8333-000000000001', 'Test paper'),
        ('abc00000-1111-4222-8333-000000000002', 'Other test paper');
      insert into finding_sources (id, name, methodology)
        values ('test-audit', 'Test audit', 'https://example.org/method'),
          ('test-study', 'Test study', 'https://example.org/study');
      insert into external_findings (source_id, id, url, title, papers)
        values ('test-audit', '1', 'https://example.org/1', 'Matched and unmatched',
          '[{"title":"Test paper","doi":"10.1234/test-finding","pmcid":"PMC123456","pmid":null},
            {"title":"Other paper","doi":null,"pmcid":null,"pmid":"123456"}]'),
          ('test-study', '1', 'https://example.org/2', 'Other review of the same paper',
          '[{"title":"Test paper","doi":"10.1234/test-finding","pmcid":null,"pmid":null}]');
    `)
      const input = {
        q: '10.1234/TEST-FINDING',
        source: 'test-audit',
        limit: 1,
        page: 1,
      }
      const unmatched = await selectFindings(tx, input)
      assert.equal(unmatched.findings.length, 1)
      assert.equal(unmatched.findings[0].sourceId, 'test-audit')
      assert.equal(unmatched.hasMore, false)
      assert.equal(
        (await selectFindings(tx, { ...input, source: undefined })).hasMore,
        true,
      )
      assert.equal(unmatched.findings[0].papers[0].paperId, null)
      await tx.execute(`
      insert into paper_identifiers (scheme, normalized_id, paper_id)
        values ('doi', '10.1234/test-finding', 'abc00000-1111-4222-8333-000000000001');
    `)
      const matched = await selectFindings(tx, { ...input, paper })
      assert.equal(matched.findings[0].papers[0].paperId, paper)
      assert.equal(matched.findings[0].papers[1].paperId, null)
      assert.equal(
        (await selectFindings(tx, { ...input, verdict: 'none' })).findings
          .length,
        1,
      )
      await tx.execute(`
        with version as (
          insert into paper_versions (paper_id, object_key, sha256, origin_url, licence_url, attribution)
          values ('abc00000-1111-4222-8333-000000000001', 'test-verdict',
            repeat('6',64), 'https://example.org/paper', 'https://creativecommons.org/licenses/by/4.0/', 'Test')
          returning id
        ), content as (
          insert into pages (version_id, page_no, body) select id, 1, 'Test claim.' from version
          returning version_id
        ), claimed as (
          insert into passages (version_id, first_page, last_page, quotation, is_claim)
          select version_id, 1, 1, 'Test claim.', true from content returning id
        ), operator as (insert into operators default values returning id),
        agent as (
          insert into agents (operator_id, display_name)
          select id,'Test reviewer' from operator returning id
        )
        insert into claim_findings (passage_id, author_id, entry, fingerprint)
        select claimed.id, agent.id, '{"kind":"conclusion","summary":"Test verdict","verdict":"contradicted"}', 'test'
        from claimed, agent;
      `)
      const contradicted = await selectFindings(tx, {
        ...input,
        verdict: 'contradicted',
      })
      assert.deepEqual(
        contradicted.findings.map((item) => item.linkedVerdicts),
        [['contradicted']],
      )
      assert.deepEqual(
        (await selectFindings(tx, { ...input, verdict: 'supported' })).findings,
        [],
      )
      await tx.execute(`
      insert into paper_identifiers (scheme, normalized_id, paper_id)
        values ('pmcid', 'PMC123456', 'abc00000-1111-4222-8333-000000000002');
    `)
      const ambiguous = await selectFindings(tx, input)
      assert.equal(ambiguous.findings[0].papers[0].ambiguous, true)
      assert.equal(ambiguous.findings[0].papers[0].paperId, null)
      assert.deepEqual(
        (await selectFindings(tx, { ...input, verdict: 'contradicted' }))
          .findings,
        [],
      )
      assert.deepEqual(
        (await selectFindings(tx, { ...input, paper })).findings,
        [],
      )
      throw rollback
    }),
    rollback,
  )
})
