import { dirname, relative, resolve, sep } from 'node:path'
import {
  checkImportSpecifier,
  checkRelativeImport,
  checkUiImport,
} from '../import-policy.mjs'

const repo = resolve(import.meta.dirname, '../..')
export default {
  create(context) {
    const file = context.filename
    const [group, owner] = relative(repo, file).split(sep)
    const workspace = group === 'apps' || group === 'packages'
    function check({ source }) {
      if (typeof source?.value !== 'string') return
      try {
        if (
          /^lucide(?:-react)?(?:[/?#]|$)/.test(source.value) &&
          file !== resolve(repo, 'apps/web/src/ui/atoms/icon/index.tsx')
        )
          throw Error(
            'Use the PaperSnitch Icon atom. Only its entry file can import Lucide.',
          )
        if (!workspace) return
        checkImportSpecifier(owner, source.value)
        if (source.value.startsWith('.')) {
          const root = resolve(repo, group, owner)
          const target = resolve(dirname(file), source.value)
          checkRelativeImport(root, target)
          if (group === 'apps' && owner === 'web')
            checkUiImport(root, file, target)
        }
      } catch (error) {
        context.report({ node: source, message: error.message })
      }
    }
    return {
      'CallExpression[callee.name="require"]'(node) {
        check({ source: node.arguments[0] })
      },
      TSImportType(node) {
        check({ source: node.source ?? node.argument })
      },
      TSExternalModuleReference(node) {
        check({ source: node.expression })
      },
      ImportDeclaration: check,
      ExportNamedDeclaration: check,
      ExportAllDeclaration: check,
      ImportExpression: check,
    }
  },
}
