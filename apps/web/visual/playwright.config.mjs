import { resolve } from 'node:path'
import { defineConfig } from '@playwright/test'

const baseURL = 'http://127.0.0.1:6106'
const artifacts = resolve(import.meta.dirname, '../dist/storybook-visual')

export default defineConfig({
  testDir: '.',
  fullyParallel: true,
  workers: 2,
  updateSnapshots: 'none',
  snapshotPathTemplate: '{testDir}/snapshots/{arg}{ext}',
  outputDir: resolve(artifacts, 'results'),
  reporter: [
    ['list'],
    ['html', { outputFolder: resolve(artifacts, 'report'), open: 'never' }],
  ],
  use: {
    baseURL,
    browserName: 'chromium',
    viewport: { width: 1280, height: 900 },
    deviceScaleFactor: 1,
    colorScheme: 'light',
    locale: 'en-GB',
    timezoneId: 'UTC',
  },
  webServer: {
    cwd: import.meta.dirname,
    command: 'node serve.mjs',
    url: baseURL,
  },
})
