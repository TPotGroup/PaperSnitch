import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createDatabase, selectLinks } from '../../packages/db/public.ts'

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
      assert.deepEqual(
        first.links.map((link) => link.entry),
        ['Reference 76', 'Reference 78'],
      )
      assert.equal(first.groups.papers[0].paperId, citing)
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
      throw rollback
    }),
    (error) => error === rollback,
  )
})
