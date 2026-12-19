import assert from 'node:assert/strict'

export async function relationships(db, a, paperId, from) {
  async function add(doi, hash) {
    const {
      rows: [paper],
    } = await db.$client.query(
      `
      with p as (insert into papers(title) values ($1) returning id),
      i as (insert into paper_identifiers select 'doi',$1,id from p),
      v as (insert into paper_versions (paper_id,object_key,sha256,origin_url,licence_url,attribution)
        select id,$2,repeat($2,64),'https://example.org/paper.pdf','https://creativecommons.org/licenses/by/4.0/','Test' from p returning id,paper_id),
      pages_added as (insert into pages select id,1,'Test' from v)
      select id as "versionId",paper_id as "paperId" from v`,
      [doi, hash],
    )
    return paper
  }
  const early = await add('10.1234/early', 'a')
  const background = await add('10.1234/later', 'b')
  const incoming = async (id) =>
    (await a.call('list_links', { paperId: id, direction: 'incoming' })).links
  assert.ok(
    (await incoming(early.paperId)).some((item) => item.citingId === paperId),
  )
  const to = {
    versionId: early.versionId,
    firstPage: 1,
    lastPage: 1,
    locator: 'Table 1',
    quotation: 'Experiment',
  }
  const analysis = {
    relation: 'uses',
    explanation: 'The calculation uses this table.',
    from,
    to,
  }
  const { discussionId } = await a.call('start_discussion', {
    paperId,
    title: 'Data source',
    body: 'Does the table support the calculation?',
    analyses: [analysis],
  })
  const page = { page: 1, startsMidPage: false, endsMidPage: false }
  const sources = {
    from: { ...page, text: 'Introduction', status: 'unquoted' },
    to: { ...page, text: 'Test', status: 'no-match' },
  }
  const links = await incoming(early.paperId)
  const paired = links.find((item) => item.kind === 'analysis')
  assert.deepEqual(
    (await a.call('get_thread', { discussionId })).discussion.analyses,
    [
      {
        ...analysis,
        claim: paired.id,
        sources,
        from: { ...from, paperId },
        to: { ...to, paperId: early.paperId },
      },
    ],
  )
  assert.equal(paired.discussionId, discussionId)
  assert.deepEqual(paired.to, to)
  assert.deepEqual(paired.sources, sources)
  assert.equal(paired.fromPaperId, paperId)
  assert.ok(
    (await a.call('list_links', { paperId, direction: 'outgoing' })).links.some(
      (item) => item.id === paired.id,
    ),
  )
  assert.deepEqual(
    (await incoming(background.paperId)).map((link) => link.kind),
    ['citation'],
  )
}
