import js from '@eslint/js'
import hooks from 'eslint-plugin-react-hooks'
import { defineConfig } from 'eslint/config'
import ts from 'typescript-eslint'
import uiAtoms from './scripts/eslint/ui-atoms.mjs'
import workspaceImports from './scripts/eslint/workspace-imports.mjs'

export default defineConfig(
  { ignores: ['**/dist/**', 'apps/web/src/routeTree.gen.ts'] },
  js.configs.recommended,
  {
    files: ['tests/formal/*.tla.ts'],
    // TLA-ts supplies every initial value for uninitialized top-level variables.
    rules: { 'no-unassigned-vars': 'off' },
  },
  {
    files: ['apps/web/src/**/*.{ts,tsx}'],
    plugins: { 'react-hooks': hooks, ui: { rules: { atoms: uiAtoms } } },
    rules: { 'react-hooks/rules-of-hooks': 'error', 'ui/atoms': 'error' },
  },
  {
    files: ['**/*.{ts,tsx,mts,cts}'],
    extends: [ts.configs.strictTypeChecked],
    languageOptions: {
      parserOptions: { project: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/switch-exhaustiveness-check': 'error',
    },
  },
  {
    files: ['**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}'],
    plugins: { workspace: { rules: { imports: workspaceImports } } },
    rules: { 'workspace/imports': 'error' },
  },
  {
    files: ['{apps,packages}/**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}'],
    languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '^(?!\\./dist/server/server\\.js$)\\.{1,2}/.*\\.jsx?$',
              message: 'Use the actual TypeScript file extension.',
            },
          ],
        },
      ],
      eqeqeq: 'error',
      'no-restricted-syntax': [
        'error',
        ...[
          'Identifier[name="useEffect"]',
          'Literal[value="useEffect"][parent.computed=true]',
        ].map((selector) => ({
          selector,
          message:
            'useEffect is prohibited. Use route loaders, derived values or event handlers.',
        })),
        {
          selector: String.raw`ImportExpression[source.value=/^\.{1,2}\x2f.*\.jsx?$/]`,
          message: 'Use the actual TypeScript file extension.',
        },
        'ImportExpression[source.type!="Literal"]',
        'CallExpression[callee.name="require"]',
      ],
    },
  },
)
