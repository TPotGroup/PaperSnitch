import test from 'node:test'
import assert from 'node:assert/strict'
import { ESLint } from 'eslint'
import { checkImport, checkCycles } from '../scripts/boundaries.mjs'
test('all workspace pairs and private imports', () => {
  const names = ['web', 'worker', 'core', 'db', 'providers', 'documents']
  for (const from of names)
    for (const to of names) {
      const ok =
        (from !== 'core' && to === 'core') ||
        (['web', 'worker'].includes(from) &&
          ['db', 'documents'].includes(to)) ||
        (from === 'worker' && to === 'providers')
      const check = () => checkImport(from, '@papersnitch/' + to)
      if (ok) check()
      else assert.throws(check)
      assert.throws(() => checkImport(from, '@papersnitch/' + to + '/src'))
    }
  assert.throws(() =>
    checkCycles(
      new Map([
        ['a', ['b']],
        ['b', ['a']],
      ]),
    ),
  )
})
test('ban hooks including aliases, custom hooks and computed access', async () => {
  const lint = new ESLint()
  for (const code of [
    "import {useState as state} from 'react'",
    'React.useEffect(fn)',
    "React['useMemo'](fn)",
    'function useCustom(){}',
    'use(data)',
  ]) {
    const [result] = await lint.lintText(code, {
      filePath: 'apps/web/src/example.js',
    })
    assert.ok(
      result.messages.some((m) => m.ruleId === 'no-restricted-syntax'),
      code,
    )
  }
})
