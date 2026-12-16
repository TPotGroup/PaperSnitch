import { readFileSync, globSync } from 'node:fs'
import { resolve, dirname, relative } from 'node:path'
import { argv } from 'node:process'
import { pathToFileURL } from 'node:url'
import ts from 'typescript'

export const allowed = {
  contracts: [],
  core: ['contracts'],
  db: ['core', 'contracts'],
  documents: ['core'],
  providers: ['core'],
  web: ['contracts'],
  api: ['contracts', 'core', 'db', 'documents'],
  worker: ['contracts', 'core', 'db', 'documents', 'providers'],
}
const publicPaths = new Map(
  globSync('packages/*/package.json').map((file) => {
    const pkg = JSON.parse(readFileSync(file, 'utf8'))
    return [pkg.name, new Set(Object.keys(pkg.exports ?? {}))]
  }),
)
export function checkDependency(owner, spec) {
  if (!spec.startsWith('@papersnitch/')) return
  const [, target] = spec.split('/')
  if (!allowed[owner]?.includes(target))
    throw Error(owner + ' cannot import ' + spec)
}
export function checkImport(owner, spec) {
  if (!spec.startsWith('@papersnitch/')) return
  checkDependency(owner, spec)
  const [, target, ...parts] = spec.split('/')
  if (!publicPaths.get('@papersnitch/' + target)?.has('./' + parts.join('/')))
    throw Error('Private import ' + spec)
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
    for (const file of globSync(
      root + '/**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}',
      { exclude: ['**/node_modules/**', '**/dist/**'] },
    )) {
      const edges = []
      graph.set(resolve(file), edges)
      for (const { fileName: spec } of ts.preProcessFile(
        readFileSync(file, 'utf8'),
        true,
        true,
      ).importedFiles) {
        checkImport(owner, spec)
        if (
          spec.startsWith('@papersnitch/') &&
          !Object.hasOwn(deps, spec.split('/').slice(0, 2).join('/'))
        )
          throw Error('Undeclared ' + spec)
        if (!spec.startsWith('.') && !spec.startsWith('/')) continue
        const target = resolve(dirname(file), spec)
        if (relative(root, target).startsWith('..'))
          throw Error(file + ' crosses a package boundary')
        const result = ts.resolveModuleName(
          spec,
          resolve(file),
          { moduleResolution: ts.ModuleResolutionKind.Bundler, allowJs: true },
          ts.sys,
        ).resolvedModule
        if (!result) throw Error('Unresolved ' + spec + ' in ' + file)
        edges.push(result.resolvedFileName)
      }
    }
  }
  checkCycles(graph)
}
if (argv[1] && pathToFileURL(argv[1]).href === import.meta.url) checkWorkspace()
