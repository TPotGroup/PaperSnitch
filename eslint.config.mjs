import js from '@eslint/js'
import { defineConfig } from 'eslint/config'
import ts from 'typescript-eslint'
import workspaceImports from './scripts/eslint/workspace-imports.mjs'

export default defineConfig(
  { ignores: ['**/dist/**'] },
  js.configs.recommended,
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
    files: ['{apps,packages}/**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}'],
    plugins: { workspace: { rules: { imports: workspaceImports } } },
    languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
    rules: {
      'workspace/imports': 'error',
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '^\\.{1,2}/.*\\.jsx?$',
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
