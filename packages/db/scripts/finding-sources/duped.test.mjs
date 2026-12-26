import assert from 'node:assert/strict'
import { test } from 'node:test'
import { duped } from './duped.mjs'

test('Duped preserves the source category, figure link and both paper identifiers', () => {
  const record = {
    id: '2020.PMC123.fig1--2023.PMC456.fig2',
    papers: [
      { label: 'First', title: 'Full title', pmcid: 'PMC123', doi: '' },
      { label: 'Second', pmcid: 'PMC456', doi: '10.1234/test' },
    ],
  }
  const input = { feed: [], findings: [], eyes: [record], fixed: [] }
  const [item] = duped.parse('DATA(' + JSON.stringify(input) + ')')
  assert.equal(
    item.url,
    'https://rtrd.dev/duped/#2020.PMC123.fig1--2023.PMC456.fig2',
  )
  assert.match(item.title, /Warrants more eyes/)
  assert.deepEqual(
    item.papers.map((p) => [p.title, p.pmcid, p.doi]),
    [
      ['Full title', 'PMC123', null],
      ['Second', 'PMC456', '10.1234/test'],
    ],
  )
  assert.throws(() => duped.parse('DATA({});other()'))
})
