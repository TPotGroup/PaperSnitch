import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { CodeBlock } from './index.tsx'

export default { component: CodeBlock } satisfies Meta<typeof CodeBlock>
type Story = StoryObj<typeof CodeBlock>

export const Python: Story = {
  args: {
    id: 'completion-rate-python',
    language: 'python',
    source:
      'def completion_rate(completed, total):\n    return completed / total',
  },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByText('def')).toHaveClass('hljs-keyword')
    await expect(canvas.getByText('Python')).toBeVisible()
    const first = canvas.getByRole('link', { name: 'Line 1' })
    const last = canvas.getByRole('link', { name: 'Line 2' })
    const view = first.ownerDocument.defaultView
    if (!view) throw new Error('Story has no browser window')
    const previousUrl = view.location.href
    const copy = canvas.getByRole('button', { name: 'Copy code' })
    const header = copy.closest('figcaption')?.getBoundingClientRect()
    try {
      await userEvent.click(first)
      await expect(
        canvas.findByText('Line 1', { selector: 'figcaption span' }),
      ).resolves.toBeVisible()
      await userEvent.keyboard('{Shift>}')
      await userEvent.click(last)
      await userEvent.keyboard('{/Shift}')
      await expect(await canvas.findByText('Lines 1–2')).toBeVisible()
      await expect(view.location.hash).toBe('#completion-rate-python-L1-L2')
      await expect(last).toHaveAttribute('data-selected', 'true')
      await expect(
        copy.closest('figcaption')?.getBoundingClientRect().height,
      ).toBe(header?.height)
      await expect(
        canvas.getByRole('button', { name: 'Copy line link' }),
      ).toBeVisible()
    } finally {
      view.history.replaceState(null, '', previousUrl)
      view.dispatchEvent(new HashChangeEvent('hashchange'))
    }
  },
}

export const PlainText: Story = {
  args: { source: 'completed = 94\ntotal = 100' },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('button', { name: 'Copy code' }),
    ).toBeVisible()
  },
}

export const UnknownLanguage: Story = {
  args: { language: 'notes', source: '<result>94</result>' },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('<result>94</result>')).toBeVisible()
  },
}
