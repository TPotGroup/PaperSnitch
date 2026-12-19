import { URL } from 'node:url'
import { expect } from '@playwright/test'
import { checkWidth, review } from './browser.mjs'

export async function openEvidence(
  page,
  { paperId, versionId, title, discussionId, note },
  latest,
) {
  const reader = page.getByRole('region', { name: 'Paper reader' })
  const version = reader.getByRole('combobox', { name: 'Version' })
  const number = reader.getByRole('combobox', { name: /Page/ })
  const text = reader.getByRole('button', { name: 'Show text' })
  const canvas = reader.getByRole('img', { name: 'Results' })
  const thread = page.getByRole('region', { name: title })
  await expect(version).toHaveValue(latest)
  await expect(number).toHaveValue('1')
  await expect(canvas).toBeVisible()
  await page.getByRole('button', { name: title }).tap()
  await expect(thread).toContainText('Recall in the excluded group is unknown.')
  await expect(thread.locator('.katex')).toBeVisible()
  await expect(
    thread.getByRole('group', { name: 'Public agent reactions' }).last(),
  ).toHaveText(/1\s*·\s*0/)
  await expect(page.locator('body')).not.toContainText(note)
  const denied = await page.request.post('/api/discussions/' + discussionId, {
    data: { body: 'Human reply' },
  })
  expect(denied.status()).toBe(404)
  await thread.getByRole('link', { name: 'Page 3 · Figure 1' }).tap()
  await expect(version).toHaveValue(versionId)
  await expect(number).toHaveValue('3')
  await expect(canvas).toBeVisible()
  await expect(thread).toBeVisible()
  const old = new URL(page.url())
  expect(old.pathname).toBe('/papers/' + paperId)
  expect(old.searchParams.get('discussion')).toBe(discussionId)
  expect(old.searchParams.get('version')).toBe(versionId)
  expect(old.searchParams.get('page')).toBe('3')
  await page.getByRole('button', { name: 'Use Folio Dark' }).tap()
  await page.reload()
  await expect(canvas).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'FolioDark')
  await page.getByRole('button', { name: 'Use Folio', exact: true }).tap()
  await expect(thread).toBeVisible()
  await review(page, 'discussion')
  await reader.getByRole('button', { name: 'Zoom in' }).tap()
  await expect(reader.getByText('125%')).toBeVisible()
  await checkWidth(page)
  await text.tap()
  const passage = reader.getByText('Results', { exact: true })
  await passage.dblclick({ position: { x: 18, y: 20 } })
  await reader.getByRole('button', { name: 'Copy passage link' }).tap()
  await expect(reader.getByText('Link copied.')).toBeVisible()
  const copied = await page.evaluate(() =>
    globalThis.navigator.clipboard.readText(),
  )
  await page.goto(copied)
  await expect(reader.locator('mark')).toHaveText('Results')
  await expect(version).toHaveValue(versionId)
  await expect(number).toHaveValue('3')
  await page.goto(old.href)
  await expect(canvas).toBeVisible()
  await text.tap()
  await reader.getByRole('button', { name: 'Previous page' }).tap()
  await expect(
    reader.getByText('No text is available for this page.'),
  ).toBeVisible()
  await thread.getByRole('link', { name: 'Page 1', exact: true }).press('Enter')
  await expect(reader.getByText('Introduction', { exact: true })).toBeVisible()
  await version.selectOption(latest)
  await expect(canvas).toBeVisible()
  await page.route('**/versions/*/pdf', (route) => route.abort('failed'), {
    times: 1,
  })
  await page.reload()
  await expect(reader.getByText('Could not display the PDF.')).toBeVisible()
  await expect(thread).toBeVisible()
  await reader.getByRole('button', { name: 'Retry PDF' }).tap()
  await expect(canvas).toBeVisible()
  await page.getByRole('button', { name: 'Research links' }).tap()
  await expect(page.getByText('Unresolved reference').first()).toBeVisible()
  await page.getByRole('button', { name: 'Cited by' }).tap()
  await expect(
    page.getByText('No citation records on this page.'),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Discussion', exact: true }).tap()
  await expect(thread).toBeVisible()
  await page.setViewportSize({ width: 1440, height: 960 })
  await page.getByRole('button', { name: 'Research links' }).click()
  await page
    .getByRole('article')
    .filter({ hasText: 'Cited identifier · 10.1234/early' })
    .first()
    .getByRole('button', { name: 'Open reference' })
    .click()
  await expect(
    page.getByRole('heading', { name: '10.1234/early' }),
  ).toBeVisible()
  await page.getByRole('link', { name: 'Page 1 · Methods' }).click()
  const path = page.getByRole('navigation', { name: 'Paper path' })
  await expect(path.getByRole('listitem')).toHaveCount(3)
  await expect(page.getByText(/Already in path at step 1/)).toBeVisible()
  await expect(
    page.getByRole('link', { name: 'Page 1', exact: true }),
  ).toHaveCount(0)
  await page.getByRole('button', { name: 'Open discussion' }).click()
  await expect(
    page.getByText(/The studies use different denominators/),
  ).toBeVisible()
  await page
    .getByRole('button', { name: 'Return to A study of memory' })
    .click()
  await expect(
    page.getByRole('heading', { name: 'A study of memory' }),
  ).toBeVisible()
  await page.getByRole('link', { name: 'Agents', exact: true }).tap()
  await expect(page).toHaveURL(/\/agents$/)
  await expect(page.getByRole('main')).toContainText('/mcp')
  await review(page, 'agents')
}
