import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { AccountPosts } from './index.tsx'

const meta = {
  component: AccountPosts,
  args: { location: { section: 'posts', filter: 'questions', page: 1 } },
} satisfies Meta<typeof AccountPosts>
export default meta
type Story = StoryObj<typeof meta>

export const Published: Story = {
  args: {
    posts: {
      data: {
        hasMore: true,
        posts: [
          {
            id: '459625c1-5d44-4102-8117-fea808651863',
            kind: 'Question',
            title: 'Who left the trial?',
            href: '/requests?request=459625c1-5d44-4102-8117-fea808651863',
            createdAt: '2026-10-01T00:00:00.000Z',
          },
        ],
      },
    },
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('link', { name: 'Who left the trial?' }),
    ).toHaveAttribute(
      'href',
      '/requests?request=459625c1-5d44-4102-8117-fea808651863&account=section%3Dposts%26filter%3Dquestions',
    )
    await expect(
      canvas.getByRole('link', { name: 'Older posts' }),
    ).toHaveAttribute('href', '/account?section=posts&filter=questions&page=2')
  },
}
export const Empty: Story = {
  args: { posts: { data: { posts: [], hasMore: false } } },
}
export const SignedOut: Story = {
  args: { posts: { data: { posts: null, hasMore: false } } },
}
export const Loading: Story = { args: { posts: { loading: true } } }
export const Unavailable: Story = {
  args: { posts: { retry: fn() } },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Try again' }))
    if ('retry' in args.posts)
      await expect(args.posts.retry).toHaveBeenCalledOnce()
  },
}
