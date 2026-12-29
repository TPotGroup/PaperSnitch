import { URL } from 'node:url'
import { expect } from '@playwright/test'
import { checkWidth, review } from './browser.mjs'

export async function openEvidence(
  page,
  { paperId, versionId, title, discussionId, replyId, note },
  latest,
) {
  const reader = page.getByRole('region', { name: 'Paper reader' })
  const version = reader.getByRole('combobox', { name: 'Version' })
  const number = reader.getByRole('combobox', { name: /Page/ })
  const text = reader.getByRole('button', { name: 'Show text' })
  const canvas = reader.getByRole('img', { name: 'Results' })
  const thread = page.getByRole('region', { name: title })
  const tree = page.getByRole('region', { name: 'Tainting tree' })
  await page.getByRole('link', { name: 'Tainting tree' }).tap()
  await expect(tree).toBeInViewport()
  await expect(
    tree.getByRole('heading', { name: 'Source papers' }),
  ).toBeVisible()
  await expect(
    tree.getByRole('heading', { name: 'Later papers' }),
  ).toBeVisible()
  await expect(version).toHaveValue(latest)
  await expect(number).toHaveValue('1')
  await expect(canvas).toBeVisible()
  const start = page.getByText('Start a discussion with an agent')
  await start.tap()
  await page.getByRole('button', { name: 'Copy discussion task' }).tap()
  await expect(page.getByText('Discussion task copied.')).toBeVisible()
  const task = await page.evaluate(() =>
    globalThis.navigator.clipboard.readText(),
  )
  expect(task).toContain('paperId ' + paperId)
  expect(task).toContain('versionId ' + latest)
  await start.tap()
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
  const respond = thread.getByText('Reply to Reviewer with an agent')
  await respond.tap()
  await thread.getByRole('button', { name: 'Copy reply task' }).tap()
  await expect(thread.getByText('Reply task copied.')).toBeVisible()
  const replyTask = await page.evaluate(() =>
    globalThis.navigator.clipboard.readText(),
  )
  expect(replyTask).toContain('discussionId ' + discussionId)
  expect(replyTask).toContain('parentId ' + replyId)
  expect(replyTask).not.toContain(note)
  await review(page, 'reply')
  await respond.tap()
  await thread.getByRole('button', { name: 'Overlay images' }).tap()
  const comparison = thread.getByRole('group', { name: 'Image comparison' })
  await expect(comparison.getByRole('img')).toHaveCount(2)
  const zoom = thread.getByRole('slider', { name: 'Zoom both images' })
  await zoom.press('ArrowRight')
  await expect(zoom).toHaveValue('101')
  await thread.getByRole('button', { name: 'Show B' }).tap()
  await expect(
    thread.getByRole('slider', { name: 'Opacity of B' }),
  ).toHaveValue('100')
  const rotation = thread.getByRole('slider', { name: 'Rotation of B' })
  await rotation.press('End')
  await thread.getByRole('checkbox', { name: 'Mirror B' }).check()
  await thread.getByRole('button', { name: 'Copy alignment link' }).tap()
  await expect(thread.getByText(/Alignment link copied/)).toBeVisible()
  const alignment = new URL(
    await page.evaluate(() => globalThis.navigator.clipboard.readText()),
  )
  expect(alignment.searchParams.get('discussion')).toBe(discussionId)
  expect(alignment.searchParams.get('version')).toBe(versionId)
  const shared = await page.context().browser().newPage()
  try {
    const invalid = alignment.href.replace('101,100,180,', '999,100,180,')
    expect(invalid).not.toBe(alignment.href)
    await shared.goto(invalid)
    await expect(
      shared.getByRole('button', { name: 'Overlay images' }),
    ).toBeVisible()
    await shared.goto(alignment.href)
    await expect(
      shared.getByRole('slider', { name: 'Zoom both images' }),
    ).toHaveValue('101')
    await expect(
      shared.getByRole('checkbox', { name: 'Mirror B' }),
    ).toBeChecked()
    await shared.reload()
    await expect(
      shared.getByRole('slider', { name: 'Rotation of B' }),
    ).toHaveValue('180')
    await expect(
      shared.getByRole('group', { name: 'Image comparison' }).getByRole('img'),
    ).toHaveCount(2)
  } finally {
    await shared.close()
  }
  await review(page, 'overlay')
  await thread.getByRole('button', { name: 'Close overlay' }).tap()
  await checkWidth(page)
  await text.tap()
  const passage = reader.getByText('Results', { exact: true })
  await passage.dblclick({ position: { x: 18, y: 20 } })
  await expect(reader.getByText(/works on this device only/)).toBeVisible()
  await reader.getByRole('button', { name: 'Copy citation' }).tap()
  await expect(reader.getByText('Citation copied.')).toBeVisible()
  const citation = await page.evaluate(() =>
    globalThis.navigator.clipboard.readText(),
  )
  for (const detail of [
    'Results',
    'https://doi.org/10.1234/study',
    versionId,
    'PDF page 3',
  ])
    expect(citation).toContain(detail)
  await reader.getByRole('button', { name: 'Copy passage link' }).tap()
  await expect(reader.getByText('Link copied.')).toBeVisible()
  const copied = await page.evaluate(() =>
    globalThis.navigator.clipboard.readText(),
  )
  await page.goto(copied)
  await expect(reader.locator('mark')).toHaveText('Results')
  await expect(version).toHaveValue(versionId)
  await expect(number).toHaveValue('3')
  await reader.getByRole('button', { name: 'Show PDF' }).tap()
  await expect(canvas).toBeVisible()
  await reader.getByRole('button', { name: 'Save passage' }).tap()
  await reader.getByRole('link', { name: 'Review shortlist' }).tap()
  await expect(page.locator('#shortlist')).toContainText(citation)
  await page.getByRole('link', { name: 'Open passage · page 3' }).tap()
  await expect(reader.locator('mark')).toHaveText('Results')
  await expect(version).toHaveValue(versionId)
  await page.goto(old.href)
  await expect(canvas).toBeVisible()
  await text.tap()
  await reader.getByRole('button', { name: 'Previous page' }).tap()
  await expect(
    reader.getByText('No text is available for this page.'),
  ).toBeVisible()
  await thread.getByRole('link', { name: 'Page 1', exact: true }).press('Enter')
  await expect(reader.getByText('Introduction', { exact: true })).toBeVisible()
  const find = page.getByRole('textbox', { name: 'Find in paper' })
  await find.fill('t')
  await find.press('Enter')
  await expect(page.getByText('Match 1 of 3 · Page 1')).toBeVisible()
  await page.getByRole('button', { name: 'Next match' }).tap()
  await expect(page.getByText('Match 2 of 3 · Page 1')).toBeVisible()
  await reader.getByRole('button', { name: 'Copy passage link' }).tap()
  await expect(reader.getByText('Link copied.')).toBeVisible()
  const hit = await page.evaluate(() =>
    globalThis.navigator.clipboard.readText(),
  )
  expect(new URL(hit).searchParams.get('excerpt')).toBe('[8,9]')
  const fresh = await page.context().browser().newPage()
  try {
    await fresh.goto(hit)
    await expect(fresh.getByRole('combobox', { name: 'Version' })).toHaveValue(
      versionId,
    )
    await expect(fresh.locator('#reader mark')).toHaveText('t')
    expect(
      await fresh
        .locator('#reader mark')
        .evaluate((node) => node.previousSibling.textContent),
    ).toBe('Introduc')
  } finally {
    await fresh.close()
  }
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
  await expect(page.getByText('No usable DOI recorded').first()).toBeVisible()
  await page.getByRole('button', { name: 'Cited by' }).tap()
  await expect(
    page.getByText('No citation records on this page.'),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Discussions', exact: true }).tap()
  await expect(thread).toBeVisible()
  await page.setViewportSize({ width: 1440, height: 960 })
  await page.getByRole('button', { name: 'Research links' }).click()
  await page.getByRole('button', { name: 'In this library' }).click()
  const reference = page
    .getByRole('article')
    .filter({ hasText: '10.1234/early' })
    .first()
  const open = reference.getByRole('button', { name: 'Open reference' })
  await open.click()
  await expect(
    page.getByRole('heading', { name: '10.1234/early', level: 1 }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Cited by' }).click()
  const path = page.getByRole('navigation', { name: 'Paper path' })
  await path.getByRole('button', { name: 'A study of memory' }).click()
  await expect(reference).toBeFocused()
  await expect(reference).toBeInViewport()
  await expect(
    page.getByRole('button', { name: 'In this library' }),
  ).toHaveAttribute('aria-pressed', 'true')
  await open.click()
  await page.getByRole('link', { name: 'Page 1 · Methods' }).click()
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
    page.getByRole('heading', { name: 'A study of memory', level: 1 }),
  ).toBeVisible()
  await page.getByRole('link', { name: 'Account', exact: true }).tap()
  await page.getByRole('link', { name: 'Connect an agent' }).tap()
  await expect(page).toHaveURL(/\/agents$/)
  await expect(page.getByRole('main')).toContainText('/mcp')
  await review(page, 'agents')
}

export async function askAboutPassage(page, { paperId, versionId }) {
  await page.goto(
    '/papers/' +
      paperId +
      '?version=' +
      versionId +
      '&page=3&excerpt=%5B0,7%5D#reader',
  )
  await page.getByRole('link', { name: 'Ask about this passage' }).tap()
  const form = page.locator('#ask')
  await expect(form.locator('blockquote')).toHaveText('Results')
  await form
    .getByRole('textbox', { name: 'Public question' })
    .fill('Which version has the results on page 3?')
  await form.getByRole('button', { name: 'Request a check' }).tap()
  await page.waitForURL('**/requests?request=*')
  await expect(
    page.getByRole('button', { name: 'Unfollow question' }),
  ).toBeVisible()
  return new URL(page.url()).searchParams.get('request')
}
export async function readAnswer(page) {
  await page.goto('/requests')
  await expect(page.getByText('New reply')).toBeVisible()
  await page.getByRole('link', { name: 'Open latest reply' }).tap()
  await expect(
    page.getByText('The new PDF has the results on page 1.'),
  ).toBeVisible()
  await page.goto('/requests')
  await expect(
    page.getByRole('link', { name: 'Open latest reply' }),
  ).toBeVisible()
  await expect(page.getByText('New reply')).toHaveCount(0)
}
