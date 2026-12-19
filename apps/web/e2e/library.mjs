import { URL } from 'node:url'
import { expect } from '@playwright/test'
import { checkWidth, review } from './browser.mjs'

const receipt = (page) => page.getByRole('region', { name: 'Import status' })

export async function submitPaper(page) {
  await page.goto('/')
  await expect(page.getByText('No papers on this page.')).toBeVisible()
  await page.getByRole('link', { name: 'Import a paper' }).tap()
  await expect(
    page.getByRole('heading', { name: 'Import a paper' }),
  ).toBeVisible()
  const field = page.getByRole('textbox', { name: 'DOI, PMC ID or link' })
  const submit = page.getByRole('button', { name: 'Import paper' })
  await page.evaluate(() => globalThis.document.fonts.ready)
  const before = await submit.boundingBox()
  await field.fill('invalid'.repeat(60))
  await field.press('Enter')
  await expect(field).toBeFocused()
  await expect(field).toHaveAccessibleDescription(/Enter a complete DOI/)
  expect(await submit.boundingBox()).toEqual(before)
  await checkWidth(page)
  await page.getByRole('button', { name: /Clear DOI/ }).tap()
  await expect(field).toHaveValue('')
  await field.fill('https://pmc.ncbi.nlm.nih.gov/articles/PMC123/')
  const release = Promise.withResolvers()
  let count = 0
  await page.route('**/api/imports', async (route) => {
    if (route.request().method() === 'POST') {
      count++
      await release.promise
    }
    await route.continue()
  })
  try {
    await field.press('Enter')
    await expect(submit).toBeDisabled()
    await field.press('Enter')
  } finally {
    release.resolve()
  }
  await expect(receipt(page).getByRole('heading')).toHaveText(
    'Import in progress',
  )
  await expect(page.locator('#receipt')).toBeFocused()
  await expect(receipt(page)).toBeInViewport()
  await page.keyboard.press('Enter')
  expect(count).toBe(1)
  await page.unroute('**/api/imports')
  await page.reload()
  await expect(receipt(page).getByRole('heading')).toHaveText(
    'Import in progress',
  )
  const job = new URL(page.url()).searchParams.get('job')
  expect(job).toBeTruthy()
  return job
}

export async function openImport(page, job, existing) {
  const status = receipt(page)
  const open = status.getByRole('link', { name: 'Open paper' })
  await expect(status.getByRole('heading')).toHaveText('A study of memory', {
    timeout: 10000,
  })
  await expect(status).toContainText('Added to the library')
  await expect(status).toContainText('PMC123')
  await expect(status).not.toContainText(job)
  await expect(open).toHaveAttribute('href', '/papers/' + existing.paperId)
  await expect(page.getByText(existing.ref)).toHaveCount(0)
  await status.getByRole('link', { name: 'Import another paper' }).tap()
  await page
    .getByRole('link', { name: 'View the last import from this tab' })
    .tap()
  await expect(page).toHaveURL('/imports?job=' + job)
  await expect(open).toBeVisible()
  await page.goto('/imports?job=' + existing.jobId)
  await expect(status).toContainText('Already in the library')
  await expect(status).toContainText(existing.ref)
  await expect(open).toHaveAttribute('href', '/papers/' + existing.paperId)
  await page.goBack()
  await expect(status).toContainText('Added to the library')
  await review(page, 'import')
}

export async function findPaper(page, paperId) {
  await page
    .getByRole('navigation', { name: 'Main' })
    .getByRole('link', { name: 'Search' })
    .tap()
  const field = page.getByRole('searchbox', { name: 'Paper title' })
  await expect(field).toBeFocused()
  await page.context().setOffline(true)
  await expect(page.getByText(/You are offline/)).toBeVisible()
  await page.context().setOffline(false)
  await expect(page.getByText(/You are offline/)).toBeHidden()
  const result = page.getByRole('link', { name: 'A study of memory' })
  await expect(result).toBeVisible()
  const clear = page.getByRole('button', { name: 'Clear filters' })
  const form = page.getByRole('search')
  await expect(form).toBeVisible()
  await page.evaluate(() => globalThis.document.fonts.ready)
  const { height } = await form.boundingBox()
  await field.fill('photosynthesis')
  await expect(clear).toBeEnabled()
  expect((await form.boundingBox()).height).toBe(height)
  await expect(page.getByText('No papers match these filters.')).toBeVisible()
  await page.getByRole('button', { name: 'Clear search' }).tap()
  await expect(field).toBeFocused()
  expect((await form.boundingBox()).height).toBe(height)
  await expect(result).toBeVisible()
  await field.pressSequentially('memory')
  await field.press('Enter')
  await expect(page).toHaveURL(/title=memory/)
  await expect(
    page.getByRole('heading', { name: 'Search results' }),
  ).toBeInViewport()
  await page.getByRole('combobox', { name: 'Category' }).selectOption('ai')
  await page
    .getByRole('combobox', { name: 'Add a tag' })
    .selectOption('machine-learning')
  await page.getByRole('textbox', { name: 'Year' }).fill('1998')
  await expect(result).toHaveAttribute('href', '/papers/' + paperId)
  await expect(page).toHaveURL(/year=1998/)
  await review(page, 'library')
  const searchURL = page.url()
  await result.press('Enter')
  await expect(
    page.getByRole('heading', { name: 'A study of memory' }),
  ).toBeVisible()
  await page.goBack()
  await expect(page).toHaveURL(searchURL)
  await expect(field).toHaveValue('memory')
  await expect(
    page.getByRole('button', { name: 'Machine learning', pressed: true }),
  ).toBeVisible()
  await result.tap()
}
