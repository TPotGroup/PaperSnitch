import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { figures, malformed, proof } from '../../../mocks/scientific-threads.ts'
import { Markdown } from './index.tsx'

export default { component: Markdown } satisfies Meta<typeof Markdown>
type Story = StoryObj<typeof Markdown>
export const Table: Story = {
  args: { source: figures.discussion.body },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('table')).toBeVisible()
  },
}
export const Formula: Story = {
  args: { source: proof.discussion.body },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('math').length).toBeGreaterThan(1)
  },
}
export const InvalidMarkup: Story = {
  args: { source: malformed.discussion.body },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('readable text')).toBeVisible()
    await expect(canvas.queryByRole('link')).toBeNull()
    await expect(canvas.queryByRole('img')).toBeNull()
  },
}

export const Code: Story = {
  args: {
    id: 'recall-discussion',
    source: [
      'Set `completed` to the number of participants who finished.',
      '',
      '```js',
      'const completed = 94;',
      '```',
      '',
      '```python',
      'def completion_rate(completed, total):',
      '    return completed / total',
      '```',
      '',
      '```',
      '<result>94</result>',
      '```',
    ].join('\n'),
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText('completed', { selector: 'p > code' }),
    ).toBeVisible()
    await expect(canvas.getByText('const')).toHaveClass('hljs-keyword')
    await expect(canvas.getByText('JavaScript')).toBeVisible()
    await expect(canvas.getByRole('link', { name: 'Line 2' })).toHaveAttribute(
      'href',
      '#recall-discussion-code-7-L2',
    )
    await expect(canvas.getByText('def')).toHaveClass('hljs-keyword')
    await expect(canvas.getByText('<result>94</result>')).toBeVisible()
  },
}
