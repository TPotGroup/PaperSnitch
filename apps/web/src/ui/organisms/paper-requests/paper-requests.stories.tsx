import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { first } from '../../../mocks/papers.ts'
import { PaperRequests } from './index.tsx'

const meta = {
  component: PaperRequests,
  args: {
    title: first.title,
    passage: { page: 1, versionId: first.versionId },
    open: { requests: { data: [] }, loadingMore: false },
    onAsk: fn(),
    onSelection: fn(),
    submission: 'idle',
  },
} satisfies Meta<typeof PaperRequests>
export default meta
type Story = StoryObj<typeof meta>
export const Page: Story = {}
export const Selected: Story = {
  args: {
    passage: {
      ...meta.args.passage,
      quotation: '94 participants',
      excerpt: [0, 15],
    },
  },
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByText('94 participants')).toBeVisible()
    await userEvent.type(
      canvas.getByRole('textbox', { name: 'Public question' }),
      'Who left?',
    )
    await userEvent.click(
      canvas.getByRole('button', { name: 'Request a check' }),
    )
    await expect(args.onAsk).toHaveBeenCalledWith('Who left?', args.passage)
  },
}
export const Pending: Story = { args: { submission: 'pending' } }
export const Failed: Story = { args: { submission: 'failed' } }
