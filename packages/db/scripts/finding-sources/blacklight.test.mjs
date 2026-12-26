import assert from 'node:assert/strict'
import test from 'node:test'
import { blacklight } from './blacklight.mjs'

test('Blacklight links recipes by original key and indexes only the paper table', () => {
  const findings = blacklight.parse(`
    <a href="https://doi.org/10.1234/example">Background</a>
    <time datetime="2026-12-10"></time>
    <script>
const DATA = {"papers":[{"u":"10.1234/X (journal article id x)","t":"CO<sub>2</sub>"},{"u":"10.1234/y","t":"A study"}]};
const RECIPE_REPORTS = {
  "10.1234/X (journal article id x)": "PMC1234"
};
</script>`)
  assert.equal(findings.length, 2)
  assert.equal(findings[0].id, '10.1234/x')
  assert.deepEqual(findings[0].papers, [{ title: 'CO2', doi: '10.1234/x' }])
  assert.equal(findings[0].url, blacklight.methodology + 'recipes/PMC1234/')
  assert.equal(findings[1].url, blacklight.methodology + '#papers')
  assert.throws(
    () => blacklight.parse('<script>const DATA = run()</script>'),
    /table missing/,
  )
})
