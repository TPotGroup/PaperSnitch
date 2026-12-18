import { isAbsolute, relative } from 'node:path'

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
export function checkDependency(owner, spec) {
  if (!spec.startsWith('@papersnitch/')) return
  const [, target] = spec.split('/')
  if (!allowed[owner]?.includes(target))
    throw Error(owner + ' cannot import ' + spec)
}
export function checkImportSpecifier(owner, spec) {
  if (isAbsolute(spec) || spec.startsWith('#') || spec.startsWith('file:'))
    throw Error('Use a direct relative import in ' + owner + ' for ' + spec)
  if (!spec.startsWith('@papersnitch/')) return
  if (spec === '@papersnitch/' + owner)
    throw Error('Import directly from the source file inside this package.')
  if (spec.split('/').length !== 2)
    throw Error('Import from the public package entry point.')
  checkDependency(owner, spec)
}
export function checkRelativeImport(root, target) {
  const path = relative(root, target)
  if (path.startsWith('..')) throw Error(target + ' crosses a package boundary')
  if (/^public(?:\.ts)?$/.test(path))
    throw Error('Import directly from the source file inside this package.')
}
