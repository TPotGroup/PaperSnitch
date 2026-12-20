import assert from 'node:assert/strict'
import test from 'node:test'
import { ESLint } from 'eslint'
import ts from 'typescript-eslint'
import {
  checkCycles,
  checkEndpoint,
  checkEndpointFile,
  checkImport,
  checkInternalModule,
} from '../scripts/boundaries.mjs'
import workspaceImports from '../scripts/eslint/workspace-imports.mjs'
import {
  allowed,
  checkDependency,
  checkRelativeImport,
  checkUiImport,
} from '../scripts/import-policy.mjs'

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
test('relative imports and re-exports use TypeScript extensions', async () => {
  const lint = new ESLint()
  for (const [source, expected] of [
    ['./file.js', 1],
    ['../file.jsx', 1],
    ['./file.ts', 0],
    ['package.js', 0],
  ]) {
    for (const code of [`import '${source}'`, `export {x} from '${source}'`]) {
      const [result] = await lint.lintText(code, {
        filePath: 'apps/api/src/example.js',
      })
      assert.equal(
        result.messages.filter((m) => m.ruleId === 'no-restricted-imports')
          .length,
        expected,
        code,
      )
    }
  }
})
test('dynamic relative imports use TypeScript extensions', async () => {
  const lint = new ESLint()
  for (const [source, expected] of [
    ['../file.js', 1],
    ['./file.ts', 0],
    ['package.js', 0],
  ]) {
    const [result] = await lint.lintText(`import('${source}')`, {
      filePath: 'apps/api/src/example.js',
    })
    assert.equal(
      result.messages.filter((m) => m.ruleId === 'no-restricted-syntax').length,
      expected,
      source,
    )
  }
})
test('consumers can import only public package roots', () => {
  checkImport('web', '@papersnitch/contracts')
  checkImport('api', '@papersnitch/core')
  assert.throws(() => checkImport('web', '@papersnitch/contracts/import'))
  assert.throws(() => checkImport('web', '@papersnitch/contracts/src/import'))
  assert.throws(() => checkImport('web', '@papersnitch/db'))
  checkImport('api', '@papersnitch/db')
  checkImport('worker', '@papersnitch/db')
  assert.throws(() =>
    checkImport('api', '@papersnitch/db/src/queries/tags/list-tags.ts'),
  )
  checkImport('api', '@papersnitch/documents')
})
test('internal imports must bypass the package entry', () => {
  assert.throws(() => checkImport('contracts', '@papersnitch/contracts'))
  checkRelativeImport('packages/contracts', 'packages/contracts/src/paper.ts')
  assert.throws(() =>
    checkRelativeImport(
      'packages/contracts',
      'packages/contracts/src/../public.ts',
    ),
  )
  assert.throws(() =>
    checkRelativeImport('packages/db', 'packages/contracts/src/paper.ts'),
  )
})

test('internal modules cannot create another barrel', () => {
  checkInternalModule('paper.ts', 'export const limit = 1')
  for (const code of [
    "export * from './paper.js'",
    "export { paperId } from './paper.js'",
    "export type { Paper } from './paper.js'",
  ])
    assert.throws(() => checkInternalModule('fields.ts', code))
})

test('apps and packages reject indirect re-exports and import shortcuts', () => {
  for (const owner of Object.keys(allowed)) {
    assert.throws(() => checkImport(owner, '@papersnitch/' + owner))
    assert.throws(() => checkImport(owner, '#fields'))
    assert.throws(() =>
      checkInternalModule(
        owner + '/src/fields.ts',
        "import {id as local} from './paper.js'; export {local as id}",
      ),
    )
    assert.throws(() =>
      checkInternalModule(
        owner + '/src/fields.ts',
        "import paper from './paper.js'; export default paper",
      ),
    )
  }
})
test('endpoint adapters use the domain and filename of a contract', () => {
  const contracts = new Set(['imports/propose-paper.ts', 'flat.ts'])
  checkEndpoint('imports/propose-paper.ts', contracts)
  for (const name of [
    'flat.ts',
    'imports/submit-paper.ts',
    'other/propose-paper.ts',
  ])
    assert.throws(() => checkEndpoint(name, contracts))
})

test('browser request functions belong in api and match a contract', () => {
  const paths = new Set(['imports/propose-paper.ts'])
  const check = (path) =>
    checkEndpointFile('apps/web', 'apps/web/src/' + path, paths)
  check('api/imports/propose-paper.ts')
  assert.throws(() => check('endpoints/imports/propose-paper.ts'))
  assert.throws(() => check('api/imports/missing.ts'))
})

test('editor reports internal entry points and private imports', async () => {
  const [result] = await new ESLint().lintText(
    `
import '@papersnitch/core'
export {x} from '../public.ts'
import('@papersnitch/contracts/src/import.ts')
import '../../contracts/public.ts'
import './import.ts'
import '@papersnitch/contracts'
`,
    { filePath: 'packages/core/src/example.js' },
  )
  assert.deepEqual(
    result.messages
      .filter((m) => m.ruleId === 'workspace/imports')
      .map((m) => m.line),
    [2, 3, 4, 5],
  )
})

function workspaceImportLinter() {
  return new ESLint({
    overrideConfigFile: true,
    overrideConfig: {
      files: ['**/*.tsx'],
      languageOptions: { parser: ts.parser },
      plugins: { workspace: { rules: { imports: workspaceImports } } },
      rules: { 'workspace/imports': 'error' },
    },
  })
}

test('only the Icon atom can import Lucide', async () => {
  const lint = workspaceImportLinter()
  const code = `
    import { Search } from 'lucide-react'
    export * from 'lucide-react/icons'
    import('lucide-react')
    type Glyph = import('lucide-react').LucideIcon
  `
  for (const [file, expected] of [
    ['icon', 0],
    ['button', 4],
  ]) {
    const [result] = await lint.lintText(code, {
      filePath: 'apps/web/src/ui/atoms/' + file + '/index.tsx',
    })
    assert.equal(result.fatalErrorCount, 0, JSON.stringify(result.messages))
    assert.equal(
      result.messages.filter((m) => m.ruleId === 'workspace/imports').length,
      expected,
      JSON.stringify(result.messages),
    )
  }
})

test('cross-component imports use the component entry file', async () => {
  const root = 'apps/web'
  const button = root + '/src/ui/atoms/button/index.tsx'
  const icon = root + '/src/ui/atoms/icon'
  checkUiImport(root, button, icon + '/index.tsx')
  const sample = root + '/src/mocks/papers.ts'
  assert.throws(() => checkUiImport(root, button, sample))
  checkUiImport(root, icon + '/icon.stories.tsx', sample)
  checkUiImport(root, button, root + '/src/ui/atoms/button/button.module.css')
  assert.throws(() =>
    checkUiImport(root, button, icon + '/icon-preview.module.css'),
  )
  assert.throws(() => checkUiImport(root, button, icon))
  assert.throws(() =>
    checkUiImport(
      root,
      root + '/src/routes/paper.tsx',
      icon + '/icon.stories.tsx',
    ),
  )

  const [result] = await workspaceImportLinter().lintText(
    [
      "import '../icon/index.tsx'",
      "import './button.module.css'",
      "import '../icon/icon-preview.module.css'",
      "import('../icon/icon.stories.tsx')",
      "type Story = import('../icon/icon.stories.tsx').Catalogue",
    ].join('\n'),
    { filePath: button },
  )
  assert.deepEqual(
    result.messages
      .filter((message) => message.ruleId === 'workspace/imports')
      .map((message) => message.line),
    [3, 4, 5],
  )
})
