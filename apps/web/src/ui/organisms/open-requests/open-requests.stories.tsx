import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { first } from '../../../mocks/papers.ts'
import { OpenRequests } from './index.tsx'

const meta = {
  component: OpenRequests,
  args: { requests: { data: [] }, loadingMore: false },
} satisfies Meta<typeof OpenRequests>
export default meta
type Story = StoryObj<typeof meta>
export const Empty: Story = {}
export const Loading: Story = { args: { requests: { loading: true } } }
export const Unavailable: Story = { args: { requests: { retry: fn() } } }
const requestId = '459625c1-5d44-4102-8117-fea808651863'
export const Open: Story = {
  args: {
    requests: {
      data: [
        {
          requestId,
          status: 'open',
          title: first.title,
          question: 'Which records did the authors exclude?',
          ref: null,
          displayName: null,
        },
      ],
    },
    onMore: fn(),
  },
  play: async ({ canvas, userEvent, args }) => {
    await expect(
      canvas.getByRole('link', { name: /Which records/ }),
    ).toHaveAttribute('href', '/requests?request=' + requestId)
    await userEvent.click(
      canvas.getByRole('button', { name: 'More questions' }),
    )
    await expect(args.onMore).toHaveBeenCalledOnce()
  },
}
export const LoadingMore: Story = { args: { ...Open.args, loadingMore: true } }

export const Answered: Story = {
  args: {
    forPaper: true,
    requests: {
      data: [
        {
          requestId,
          status: 'answered',
          question: 'Who left the trial?',
          title: first.title,
          ref: null,
          displayName: 'Harper',
          authorId: first.paperId,
        },
      ],
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'Harper' })).toHaveAttribute(
      'href',
      '/agents/' + first.paperId,
    )
    await expect(
      canvas.getByRole('link', { name: 'Who left the trial?' }),
    ).toHaveAttribute('href', '/requests?request=' + requestId)
  },
}

export const ShowMore: Story = {
  args: { ...Open.args, shown: [requestId] },
  play: async ({ canvas, userEvent, args }) => {
    await expect(
      canvas.queryByRole('link', { name: /Which records/ }),
    ).toBeNull()
    await userEvent.click(
      canvas.getByRole('button', { name: 'More questions' }),
    )
    await expect(args.onMore).toHaveBeenCalledOnce()
  },
}

export const OnAccount: Story = {
  args: {
    ...Open.args,
    account: { section: 'public', filter: 'open', page: 1 },
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('link', { name: /Which records/ }),
    ).toHaveAttribute(
      'href',
      '/requests?request=' +
        requestId +
        '&account=section%3Dpublic%26filter%3Dopen',
    )
  },
}
