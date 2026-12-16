import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import test from 'node:test'
import ts from 'typescript'

test('HTTP contracts require exact route keys and a response schema', () => {
  const file = resolve('packages/contracts/contract-check.ts')
  const code = [
    "import {define} from './src/shared/endpoint.ts'",
    "import {z} from 'zod'",
    'const response = z.strictObject({id:z.uuid()})',
    'const params = z.strictObject({id:z.uuid()})',
    "const valid = define.get('/api/items/:id',{params,response})",
    "const path: '/api/items/:id' = valid.path",
    "define.get('/api/items/:other',{params,response})",
    "define.get('/api/items/:id',{response})",
    "define.get('/api/items',{params,response})",
    "define.get('/api/items',{response,qurey:params})",
    "define.get('/api/items',{})",
    "define.get('/api/items',{response:'bad'})",
    "define.get('/api/items',{response,body:params})",
    "define.head('/api/items',{response,body:params})",
    "define.post('/api/items',{response,body:'bad'})",
    "define.put('/api/items/:other',{params,response,body:params})",
    "const post: 'POST' = define.post('/api/items',{response,body:params}).method",
    "const put: 'PUT' = define.put('/api/items/:id',{params,response,body:params}).method",
    "const patch: 'PATCH' = define.patch('/api/items/:id',{params,response,body:params}).method",
    "const remove: 'DELETE' = define.delete('/api/items/:id',{params,response}).method",
    "const head: 'HEAD' = define.head('/api/items',{response}).method",
    "const options: 'OPTIONS' = define.options('/api/items',{response}).method",
  ].join('\n')
  const options = {
    strict: true,
    noEmit: true,
    allowImportingTsExtensions: true,
    skipLibCheck: true,
    module: ts.ModuleKind.NodeNext,
    types: [],
  }
  const host = ts.createCompilerHost(options)
  const get = host.getSourceFile
  host.getSourceFile = (name, ...args) =>
    name === file
      ? ts.createSourceFile(file, code, ts.ScriptTarget.Latest)
      : get(name, ...args)
  const program = ts.createProgram([file], options, host)
  const source = program.getSourceFile(file)
  const errors = program.getSemanticDiagnostics(source)
  assert.deepEqual(
    errors.map((e) => source.getLineAndCharacterOfPosition(e.start).line + 1),
    [7, 8, 9, 10, 11, 12, 13, 14, 15, 16],
  )
})
