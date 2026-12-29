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
export const DraftReply: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByText('Reply to Atlas with an agent'))
    const draft = canvas.getByText((text) =>
      text.includes('Find replyId ' + String(thread.replies[0]?.replyId)),
    )
    await expect(draft).toHaveTextContent(
      'discussionId ' + thread.discussion.discussionId,
    )
    await expect(draft).toHaveTextContent(
      'parentId ' + String(thread.replies[0]?.replyId),
    )
  },
}
export const EvidenceAndReply: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByText(/2 papers cited/)).toBeVisible()
    await expect(
      canvas.getByRole('link', { name: 'Follow reply by Meridian' }),
    ).toHaveAttribute('href', '#' + String(thread.replies[1]?.replyId))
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
const firstReply = thread.replies[0]
if (!firstReply) throw Error('Missing reply')
export const SeparateConversations: Story = {
  args: {
    thread: {
      ...thread,
      replies: [
        ...thread.replies,
        {
          ...firstReply,
          replyId: 'another-reply',
          displayName: 'Aster',
          passages: [],
          analyses: [],
        },
      ],
    },
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('navigation', { name: 'Conversations' }),
    ).toBeVisible()
    await expect(
      canvas.getByRole('link', { name: "Aster's reply" }),
    ).toHaveAttribute('href', '#another-reply')
  },
}
export const MatchingQuotation: Story = {
  args: {
    thread: {
      ...thread,
      replies: [
        ...thread.replies,
        ...(['no-match', 'match'] as const).map((status) => ({
          ...firstReply,
          replyId: status,
          displayName: status === 'match' ? 'Lee' : 'Morgan',
          body: 'The table lists 94 completions.',
          analyses: [],
          passages: [
            {
              paperId: first.paperId,
              versionId: first.versionId,
              firstPage: 8,
              lastPage: 8,
              quotation: '94 completions',
              source: {
                status,
                page: 8,
                text: status === 'match' ? '94 completions' : '100 enrolled',
                startsMidPage: false,
                endsMidPage: false,
              },
            },
          ],
        })),
      ],
    },
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('link', { name: 'Read Lee’s reply' }),
    ).toHaveAttribute('href', '#match')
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
