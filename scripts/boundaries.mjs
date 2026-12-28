import { existsSync, globSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { argv } from 'node:process'
import { pathToFileURL } from 'node:url'
import ts from 'typescript'
import {
  allowed,
  checkDependency,
  checkImportSpecifier,
  checkRelativeImport,
  checkUiImport,
} from './import-policy.mjs'

const publicPackages = new Set()
for (const file of globSync('packages/*/package.json')) {
  const pkg = JSON.parse(readFileSync(file, 'utf8'))
  const paths = Object.keys(pkg.exports ?? {})
  if (!pkg.exports || paths.some((path) => path !== '.'))
    throw Error('Expected root exports only in ' + file)
  if (!paths.length) continue
  if (pkg.exports['.'] !== './public.ts')
    throw Error('Invalid entry in ' + file)
  const entry = resolve(dirname(file), 'public.ts')
  const source = ts.createSourceFile(
    entry,
    readFileSync(entry, 'utf8'),
    ts.ScriptTarget.Latest,
  )
  for (const statement of source.statements) {
    if (
      !ts.isExportDeclaration(statement) ||
      !statement.exportClause ||
      !ts.isNamedExports(statement.exportClause) ||
      !statement.moduleSpecifier?.text.startsWith('./src/')
    )
      throw Error('Use named source exports in ' + entry)
  }
  publicPackages.add(pkg.name)
}
export function checkImport(owner, spec) {
  checkImportSpecifier(owner, spec)
  if (spec.startsWith('@papersnitch/') && !publicPackages.has(spec))
    throw Error('Missing public entry for ' + spec)
}
export function checkInternalModule(file, code) {
  const source = ts.createSourceFile(file, code, ts.ScriptTarget.Latest)
  const imported = new Set()
  for (const statement of source.statements) {
    if (!ts.isImportDeclaration(statement)) continue
    const clause = statement.importClause
    if (clause?.name) imported.add(clause.name.text)
    const bindings = clause?.namedBindings
    if (!bindings) continue
    if (ts.isNamespaceImport(bindings)) imported.add(bindings.name.text)
    else for (const item of bindings.elements) imported.add(item.name.text)
  }
  for (const statement of source.statements) {
    if (
      ts.isExportAssignment(statement) &&
      imported.has(statement.expression.text)
    )
      throw Error('Indirect default export in ' + file)
    if (!ts.isExportDeclaration(statement)) continue
    if (
      statement.moduleSpecifier ||
      statement.exportClause?.elements.some((item) =>
        imported.has((item.propertyName ?? item.name).text),
      )
    )
      throw Error('Only a package public.ts can re-export modules in ' + file)
  }
}
export function checkEndpointFile(root, file, contracts) {
  const endpoints = root + '/src/endpoints/'
  if (root === 'apps/web' && file.startsWith(endpoints))
    throw Error(
      'Place browser requests in apps/web/src/api/ instead of ' + file,
    )
  const prefix = root === 'apps/web' ? root + '/src/api/' : endpoints
  if (file.startsWith(prefix))
    checkEndpoint(file.slice(prefix.length), contracts)
}

export function checkEndpoint(path, contracts) {
  if (!/^[a-z][a-z0-9-]*\/[a-z][a-z0-9]*(?:-[a-z0-9]+)*\.ts$/.test(path))
    throw Error('Expected <domain>/<operation>.ts for endpoint ' + path)
  if (!contracts.has(path)) throw Error('Missing matching contract for ' + path)
}
export function checkCycles(graph) {
  const done = new Set(),
    active = new Set()
  function visit(file) {
    if (active.has(file)) throw Error('Import cycle at ' + file)
    if (done.has(file)) return
    active.add(file)
    for (const dep of graph.get(file) ?? []) visit(dep)
    active.delete(file)
    done.add(file)
  }
  for (const file of graph.keys()) visit(file)
}
export function checkWorkspace() {
  const graph = new Map()
  const dependencies = new Map()
  const contracts = new Set(
    globSync('**/*.ts', { cwd: 'packages/contracts/src/endpoints' }),
  )
  for (const manifest of globSync('{apps,packages}/*/package.json')) {
    const pkg = JSON.parse(readFileSync(manifest, 'utf8'))
    const root = dirname(manifest),
      owner = root.split('/')[1]
    if (!Object.hasOwn(allowed, owner) || pkg.name !== '@papersnitch/' + owner)
      throw Error(manifest)
    const deps = {
      ...pkg.dependencies,
      ...pkg.devDependencies,
      ...pkg.peerDependencies,
      ...pkg.optionalDependencies,
    }
    for (const name of Object.keys(deps)) checkDependency(owner, name)
    dependencies.set(
      pkg.name,
      Object.keys(deps).filter((name) => name.startsWith('@papersnitch/')),
    )
    for (const file of globSync(
      root + '/**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}',
      { exclude: ['**/node_modules/**', '**/dist/**'] },
    )) {
      const code = readFileSync(file, 'utf8')
      checkEndpointFile(root, file, contracts)
      if (!publicPackages.has(pkg.name) || file !== root + '/public.ts')
        checkInternalModule(file, code)
      const edges = []
      graph.set(resolve(file), edges)
      for (const { fileName: spec } of ts.preProcessFile(code, true, true)
        .importedFiles) {
        checkImport(owner, spec)
        if (
          spec.startsWith('@papersnitch/') &&
          !Object.hasOwn(deps, spec.split('/').slice(0, 2).join('/'))
        )
          throw Error('Undeclared ' + spec)
        if (!spec.startsWith('.') && !spec.startsWith('/')) continue
        if (owner === 'web')
          checkUiImport(root, file, resolve(dirname(file), spec))
        if (file === 'apps/web/serve.mjs' && spec === './dist/server/server.js')
          continue
        if (owner === 'web' && /(?:\.css|\.md\?raw)$/.test(spec)) {
          const path = resolve(dirname(file), spec.replace(/\?raw$/, ''))
          checkRelativeImport(root, path)
          if (!existsSync(path)) throw Error('Missing asset ' + path)
          continue
        }
        const result = ts.resolveModuleName(
          spec,
          resolve(file),
          { moduleResolution: ts.ModuleResolutionKind.Bundler, allowJs: true },
          ts.sys,
        ).resolvedModule
        if (!result) throw Error('Unresolved ' + spec + ' in ' + file)
        checkRelativeImport(root, result.resolvedFileName)
        if (
          file === 'apps/web/src/routeTree.gen.ts' &&
          spec === './router.tsx' &&
          code.includes("import type { getRouter } from './router.tsx'")
        )
          continue
        edges.push(result.resolvedFileName)
      }
    }
  }
  checkCycles(dependencies)
  checkCycles(graph)
}
if (argv[1] && pathToFileURL(argv[1]).href === import.meta.url) checkWorkspace()
