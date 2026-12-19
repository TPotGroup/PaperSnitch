import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { thread } from '../../../mocks/discussions.ts'
import { first, second } from '../../../mocks/papers.ts'
import { Evidence } from './index.tsx'

const meta = {
  component: Evidence,
  args: {
    evidence: thread.discussion,
    titles: { [first.paperId]: first.title, [second.paperId]: second.title },
    onOpen: fn(),
  },
} satisfies Meta<typeof Evidence>
export default meta
type Story = StoryObj<typeof meta>
export const Passages: Story = {
  play: async ({ canvas, userEvent, args }) => {
    const link = canvas.getByRole('link', { name: 'Page 8 · Table 2' })
    await expect(link).toHaveAttribute(
      'href',
      '/papers/' +
        first.paperId +
        '?version=' +
        first.versionId +
        '&page=8#reader',
    )
    await userEvent.click(link)
    await expect(args.onOpen).toHaveBeenCalledWith(
      thread.discussion.passages[1],
    )
  },
}
export const PairedAnalysis: Story = {
  args: {
    evidence: {
      passages: [],
      analyses: thread.replies.flatMap((reply) => reply.analyses),
    },
  },
}
export const PageRange: Story = {
  args: {
    evidence: {
      passages: [
        {
          paperId: first.paperId,
          versionId: first.versionId,
          firstPage: 4,
          lastPage: 5,
          locator: 'Methods',
          quotation: 'We enrolled 100 adults for the evening test.',
        },
      ],
      analyses: [],
    },
  },
}
