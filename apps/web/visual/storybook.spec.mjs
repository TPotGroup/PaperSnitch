import { readFileSync } from 'node:fs'
import { URL } from 'node:url'
import { expect, test } from '@playwright/test'

const index = JSON.parse(
  readFileSync(new URL('../dist/storybook/index.json', import.meta.url)),
)
const stories = Object.values(index.entries).filter(
  ({ type }) => type === 'story',
)

for (const { id } of stories) {
  test(id, async ({ page }) => {
    const pageErrors = []
    page.on('pageerror', (error) => pageErrors.push(error.message))

    await page.goto(`/iframe.html?id=${encodeURIComponent(id)}&viewMode=story`)
    await page.waitForFunction(
      () =>
        globalThis.__STORYBOOK_PREVIEW__?.currentRender?.phase === 'finished',
    )
    await expect(page.locator('body')).toHaveClass(/\bsb-show-main\b/)
    await page.evaluate(async () => {
      await globalThis.document.fonts.ready
      // A citation click can scroll the sticky reader before the fonts settle.
      if (globalThis.document.getElementById('reader'))
        globalThis.scrollTo(0, 0)
    })
    expect(pageErrors).toEqual([])
    await expect(page).toHaveScreenshot(`${id}.png`, { fullPage: true })
  })
}
