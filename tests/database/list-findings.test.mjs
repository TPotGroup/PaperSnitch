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
      await tx.execute(`
      insert into paper_identifiers (scheme, normalized_id, paper_id)
        values ('pmcid', 'PMC123456', 'abc00000-1111-4222-8333-000000000002');
    `)
      const ambiguous = await selectFindings(tx, input)
      assert.equal(ambiguous.findings[0].papers[0].ambiguous, true)
      assert.equal(ambiguous.findings[0].papers[0].paperId, null)
      assert.deepEqual(
        (await selectFindings(tx, { ...input, paper })).findings,
        [],
      )
      throw rollback
    }),
    rollback,
  )
})
