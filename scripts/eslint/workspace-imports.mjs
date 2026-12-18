import { dirname, relative, resolve, sep } from 'node:path'
import { checkImportSpecifier, checkRelativeImport } from '../import-policy.mjs'

const repo = resolve(import.meta.dirname, '../..')
export default {
  create(context) {
    const file = context.filename
    const [group, owner] = relative(repo, file).split(sep)
    const root = resolve(repo, group, owner)
    function check({ source }) {
      if (typeof source?.value !== 'string') return
      try {
        checkImportSpecifier(owner, source.value)
        if (source.value.startsWith('.'))
          checkRelativeImport(root, resolve(dirname(file), source.value))
      } catch (error) {
        context.report({ node: source, message: error.message })
      }
    }
    return {
      ImportDeclaration: check,
      ExportNamedDeclaration: check,
      ExportAllDeclaration: check,
      ImportExpression: check,
    }
  },
}
