import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { AccountReturn, AccountSections } from './index.tsx'

const meta = { component: AccountSections } satisfies Meta<
  typeof AccountSections
>
export default meta
type Story = StoryObj<typeof meta>

export const Following: Story = {
  args: {
    location: { section: 'following', filter: 'imports', page: 1 },
    onNavigate: fn(),
  },
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByRole('link', { name: 'Imports' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    await userEvent.click(canvas.getByRole('link', { name: 'Papers' }))
    await expect(args.onNavigate).toHaveBeenCalledWith({
      section: 'following',
      filter: 'papers',
      page: 1,
    })
  },
}
export const Posts: Story = {
  args: { location: { section: 'posts', filter: 'findings', page: 2 } },
}
export const Agents: Story = {
  args: { location: { section: 'agents', filter: 'all', page: 1 } },
}
export const PublicQuestions: Story = {
  args: { location: { section: 'public', filter: 'answered', page: 1 } },
}
export const ReturnToFilter: Story = {
  args: Following.args,
  render: ({ location }) => <AccountReturn origin={location} />,
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('link', { name: 'Back to Following' }),
    ).toHaveAttribute('href', '/account?section=following&filter=imports')
  },
}
