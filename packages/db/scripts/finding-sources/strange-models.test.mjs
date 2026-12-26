import assert from 'node:assert/strict'
import test from 'node:test'
import { strangeModels } from './strange-models.mjs'

test('Strange Models indexes a gallery comparison once and pairs the correct paper identifiers', () => {
  const pair = `<span class="sources">
    <span><a href="https://doi.org/10.1000/a">A &amp; B</a>
      <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC123/pdf/#page=5">Figure 1</a></span>
    <span><a href="https://doi.org/10.1000/b">C</a></span>
  </span>`
  const results = strangeModels.parse(`<time datetime="2026-12-13"></time>
    <template data-item="inline-3">${pair}</template>
    <template data-item="gallery-3">${pair}</template>`)
  assert.equal(results.length, 1)
  assert.equal(
    results[0].url,
    'https://strangemodels.com/cancer/#comparison-gallery-3',
  )
  assert.deepEqual(results[0].papers, [
    { title: 'A & B', doi: '10.1000/a', pmcid: 'PMC123' },
    { title: 'C', doi: '10.1000/b', pmcid: undefined },
  ])
  assert.throws(
    () => strangeModels.parse('<template data-item="gallery-3"></template>'),
    /Incomplete/,
  )
})
