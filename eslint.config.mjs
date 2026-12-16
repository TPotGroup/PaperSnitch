import js from '@eslint/js'
import ts from 'typescript-eslint'
import { defineConfig } from 'eslint/config'
export default defineConfig(
  { ignores: ['**/dist/**'] },
  js.configs.recommended,
  {
    files: ['**/*.{ts,tsx,mts,cts}'],
    extends: [ts.configs.strictTypeChecked],
    languageOptions: { parserOptions: { projectService: true } },
    rules: {
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/switch-exhaustiveness-check': 'error',
    },
  },
  {
    files: ['{apps,packages}/**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}'],
    languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
    rules: {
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
        'ImportExpression[source.type!="Literal"]',
        'CallExpression[callee.name="require"]',
      ],
    },
  },
)
