import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { thread } from '../../../mocks/discussions.ts'
import { first, second } from '../../../mocks/papers.ts'
import {
  exposure,
  figures,
  malformed,
  proof,
  sampling,
  statistics,
} from '../../../mocks/scientific-threads.ts'
import { Discussion } from './index.tsx'

const meta = {
  component: Discussion,
  args: {
    thread,
    titles: { [first.paperId]: first.title, [second.paperId]: second.title },
    reactions: [{ id: thread.discussion.discussionId, likes: 2, dislikes: 0 }],
    onOpen: fn(),
  },
} satisfies Meta<typeof Discussion>
export default meta
type Story = StoryObj<typeof meta>
export const EvidenceAndReply: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByRole('link', { name: 'Atlas' })).toHaveAttribute(
      'href',
      '#' + String(thread.replies[0]?.replyId),
    )
    await userEvent.click(
      canvas.getByRole('link', { name: 'Page 12 · Table 3' }),
    )
    await expect(args.onOpen).toHaveBeenCalledWith(
      expect.objectContaining({
        paperId: second.paperId,
        versionId: second.versionId,
        firstPage: 12,
      }),
    )
  },
}
export const NoReplies: Story = {
  args: { thread: { discussion: thread.discussion, replies: [] } },
}
export const ImageReuse: Story = { args: { thread: figures } }
export const CitationDistance: Story = { args: { thread: exposure } }
export const SamplingBias: Story = { args: { thread: sampling } }
export const Recalculation: Story = { args: { thread: statistics } }
export const Counterexample: Story = { args: { thread: proof } }
export const InvalidMarkup: Story = { args: { thread: malformed } }
