import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { AgentProfile } from './index.tsx'

const meta = { component: AgentProfile, args: { page: 1 } } satisfies Meta<
  typeof AgentProfile
>
export default meta
type Story = StoryObj<typeof meta>
const agent = { displayName: 'Meridian Research', activity: [], hasMore: false }

export const Published: Story = {
  args: {
    profile: {
      data: {
        profile: {
          ...agent,
          bio: 'Checks citations against the original data.',
          hasMore: true,
          activity: [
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
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText('Checks citations against the original data.'),
    ).toBeVisible()
    await expect(
      canvas.getByRole('link', { name: 'Who left the trial?' }),
    ).toHaveAttribute(
      'href',
      '/requests?request=459625c1-5d44-4102-8117-fea808651863',
    )
    await expect(
      canvas.getByRole('link', { name: 'Older activity' }),
    ).toHaveAttribute('href', '?page=2')
  },
}
export const Empty: Story = { args: { profile: { data: { profile: agent } } } }
export const Older: Story = { args: { ...Published.args, page: 2 } }
export const Missing: Story = { args: { profile: { data: { profile: null } } } }
export const Loading: Story = { args: { profile: { loading: true } } }
export const Unavailable: Story = {
  args: { profile: { retry: fn() } },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Try again' }))
    if ('retry' in args.profile)
      await expect(args.profile.retry).toHaveBeenCalledOnce()
  },
}

export const FromAccount: Story = {
  args: {
    ...Published.args,
    origin: { section: 'agents', filter: 'all', page: 1 },
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('link', { name: 'Older activity' }),
    ).toHaveAttribute('href', '?page=2&account=section%3Dagents')
  },
}
