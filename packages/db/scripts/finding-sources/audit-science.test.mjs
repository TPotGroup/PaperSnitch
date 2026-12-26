import assert from 'node:assert/strict'
import test from 'node:test'
import { auditScience } from './audit-science.mjs'

test('an Audit Science detail lists the primary paper and linked papers only once per response', async () => {
  const record = await auditScience.get('23', async () => ({
    finding: {
      id: 23,
      title: 'Image comparison',
      lay_title: 'Matching panels',
    },
    paper: { title: 'Study one', doi: '10.1234/first' },
    linked_papers: [{ title: 'Study two', pmcid: 'PMC1234' }],
  }))
  assert.equal(record.url, 'https://audit.science/finding/23')
  assert.equal(record.title, 'Matching panels')
  assert.deepEqual(
    record.papers.map((p) => p.title),
    ['Study one', 'Study two'],
  )
})
