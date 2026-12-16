import assert from 'node:assert/strict'
import test from 'node:test'
import { resolve } from 'node:path'
import ts from 'typescript'

test('HTTP contracts require exact route keys and a response schema', () => {
  const file = resolve('packages/contracts/contract-check.ts')
  const code = [
    "import {defineGet,definePost,definePut,definePatch,defineDelete,defineHead,defineOptions} from './src/shared/endpoint.js'",
    "import {z} from 'zod'",
    'const response = z.strictObject({id:z.uuid()})',
    'const params = z.strictObject({id:z.uuid()})',
    "const valid = defineGet('/api/items/:id',{params,response})",
    "const path: '/api/items/:id' = valid.path",
    "defineGet('/api/items/:other',{params,response})",
    "defineGet('/api/items/:id',{response})",
    "defineGet('/api/items',{params,response})",
    "defineGet('/api/items',{response,qurey:params})",
    "defineGet('/api/items',{})",
    "defineGet('/api/items',{response:'bad'})",
    "defineGet('/api/items',{response,body:params})",
    "defineHead('/api/items',{response,body:params})",
    "definePost('/api/items',{response,body:'bad'})",
    "definePut('/api/items/:other',{params,response,body:params})",
    "const post: 'POST' = definePost('/api/items',{response,body:params}).method",
    "const put: 'PUT' = definePut('/api/items/:id',{params,response,body:params}).method",
    "const patch: 'PATCH' = definePatch('/api/items/:id',{params,response,body:params}).method",
    "const remove: 'DELETE' = defineDelete('/api/items/:id',{params,response}).method",
    "const head: 'HEAD' = defineHead('/api/items',{response}).method",
    "const options: 'OPTIONS' = defineOptions('/api/items',{response}).method",
  ].join('\n')
  const options = {
    strict: true,
    noEmit: true,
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
