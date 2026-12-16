import test from 'node:test'
import assert from 'node:assert/strict'
import { ESLint } from 'eslint'
import {
  checkImport,
  checkCycles,
  checkDependency,
} from '../scripts/boundaries.mjs'
test('all workspace pairs and private imports', () => {
  const names = [
    'web',
    'api',
    'contracts',
    'worker',
    'core',
    'db',
    'providers',
    'documents',
  ]
  for (const from of names)
    for (const to of names) {
      const ok =
        (['api', 'web', 'worker', 'core', 'db'].includes(from) &&
          to === 'contracts') ||
        (!['web', 'core', 'contracts'].includes(from) && to === 'core') ||
        (['api', 'worker'].includes(from) &&
          ['db', 'documents'].includes(to)) ||
        (from === 'worker' && to === 'providers')
      const check = () => checkDependency(from, '@papersnitch/' + to)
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
test('reject useEffect, including aliases and computed access', async () => {
  const lint = new ESLint()
  for (const code of [
    "import {useEffect as effect} from 'react'",
    'React.useEffect(fn)',
    "React['useEffect'](fn)",
    'const {useEffect: effect} = React',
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
test('allow state, refs, memoisation and custom hooks', async () => {
  const [result] = await new ESLint().lintText(
    `
 import {useState,useRef,useMemo} from 'react'
 export function usePage(){
 const [page]=useState(1)
 const ref=useRef(null)
 return useMemo(()=>({page,ref}),[page,ref])
 }`,
    { filePath: 'apps/web/src/example.js' },
  )
  assert.deepEqual(result.messages, [])
})
test('only declared public modules cross package boundaries', () => {
  checkImport('web', '@papersnitch/contracts/import')
  assert.throws(() => checkImport('web', '@papersnitch/contracts'))
  assert.throws(() => checkImport('web', '@papersnitch/contracts/src/import'))
  assert.throws(() => checkImport('web', '@papersnitch/db/import'))
})
