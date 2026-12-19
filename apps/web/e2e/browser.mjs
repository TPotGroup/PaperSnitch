import { error } from 'node:console'
import { resolve } from 'node:path'
import { chromium, expect } from '@playwright/test'
import axe from 'axe-core'

const artifacts = resolve(import.meta.dirname, '../dist/browser')

export async function openBrowser(t, baseURL) {
  const browser = await chromium.launch()
  t.after(() => browser.close())
  const page = await browser.newPage({
    baseURL,
    hasTouch: true,
    reducedMotion: 'reduce',
    permissions: ['clipboard-read', 'clipboard-write'],
    viewport: { width: 375, height: 812 },
  })
  page.setDefaultTimeout(6000)
  page.on('pageerror', (exception) => error(page.url(), exception.stack))
  page.on('console', (message) => {
    if (
      message.type() === 'error' &&
      !message.text().startsWith('Failed to load resource:')
    )
      error(page.url(), message.text())
  })
  return page
}

export async function checkWidth(page) {
  const width = page.viewportSize().width
  expect(
    await page.evaluate(() => globalThis.document.documentElement.scrollWidth),
    page.url(),
  ).toBeLessThanOrEqual(width)
}

export async function review(page, screen) {
  const initial = page.viewportSize()
  const theme = (dark) =>
    page.getByRole('button', {
      name: dark ? 'Use Folio' : 'Use Folio Dark',
      exact: true,
    })
  await expect(theme(false)).toBeVisible()
  await page.evaluate(() => globalThis.document.fonts.ready)
  await page.evaluate(axe.source)
  for (const dark of [false, true]) {
    for (const width of [320, 375, 768, 1024, 1440, 1920]) {
      await page.setViewportSize({ width, height: width < 500 ? 812 : 960 })
      await checkWidth(page)
      const name = screen + '-' + (dark ? 'dark' : 'light') + '-' + width
      await page.screenshot({
        path: resolve(artifacts, name + '.png'),
        fullPage: true,
      })
      if (width === 320 || width === 1440) {
        const issues = await page.evaluate(async () => {
          const result = await globalThis.axe.run({
            runOnly: {
              type: 'tag',
              values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'],
            },
          })
          return result.violations.flatMap(({ id, nodes }) =>
            nodes.map(({ target, failureSummary }) => ({
              id,
              target,
              failureSummary,
            })),
          )
        })
        expect(issues, name).toEqual([])
      }
    }
    await theme(dark).tap()
    await expect(theme(!dark)).toBeVisible()
  }
  await page.setViewportSize(initial)
  expect(await page.pageErrors()).toEqual([])
}
