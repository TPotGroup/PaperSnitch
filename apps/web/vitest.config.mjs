import { storybookTest } from '@storybook/addon-vitest/vitest-plugin'
import { playwright } from '@vitest/browser-playwright'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  optimizeDeps: { include: ['@tanstack/react-router'] },
  plugins: [storybookTest({ storybookUrl: 'http://127.0.0.1:6006' })],
  test: {
    name: 'storybook',
    browser: {
      enabled: true,
      headless: true,
      provider: playwright(),
      instances: [{ browser: 'chromium' }],
    },
    coverage: {
      include: ['src/ui/**/*.{ts,tsx}'],
      exclude: ['src/ui/**/*.stories.tsx'],
      reporter: ['text', 'html', 'lcov'],
      reportsDirectory: 'dist/storybook-coverage',
      reportOnFailure: true,
    },
  },
})
