import { isAbsolute, relative, sep } from 'node:path'

const uiLevels = new Set([
  'atoms',
  'molecules',
  'organisms',
  'templates',
  'brand',
])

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

export function checkUiImport(webRoot, importer, target) {
  const preview = /^(?:src\/(?:mocks|ui\/previews)\/)|\.stories\.tsx$/
  if (
    preview.test(relative(webRoot, target)) &&
    !preview.test(relative(webRoot, importer))
  )
    throw Error('Keep story data out of application modules.')
  const [src, ui, level, component, ...entry] = relative(webRoot, target).split(
    sep,
  )
  if (src !== 'src' || ui !== 'ui' || !uiLevels.has(level)) return

  const source = relative(webRoot, importer).split(sep)
  if (
    entry.length > 0 &&
    source[0] === src &&
    source[1] === ui &&
    source[2] === level &&
    source[3] === component
  )
    return
  if (entry.length === 1 && entry[0] === 'index.tsx') return

  throw Error('Import UI components through their folder index.tsx.')
}
