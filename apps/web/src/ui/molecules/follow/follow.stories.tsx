import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { thread } from '../../../mocks/discussions.ts'
import { first, second } from '../../../mocks/papers.ts'
import { Follow } from './index.tsx'

const paper = { paperId: first.paperId, title: first.title }
const claim = {
  ...paper,
  claimId: first.versionId,
  title: '94 people completed the study.',
}
const branch = {
  ...claim,
  discussionPaperId: second.paperId,
  discussionId: thread.discussion.discussionId,
  title: second.title,
}
const meta = {
  component: Follow,
  args: { target: { kind: 'paper', ...paper } },
} satisfies Meta<typeof Follow>
export default meta
type Story = StoryObj<typeof meta>
export const Paper: Story = {}
export const Claim: Story = {
  args: { target: { kind: 'claim', ...claim } },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Follow claim' }))
    await expect(
      await canvas.findByRole('link', { name: 'View updates' }),
    ).toHaveAttribute('href', '/following')
    await userEvent.click(
      canvas.getByRole('button', { name: 'Unfollow claim' }),
    )
    await expect(
      await canvas.findByRole('button', { name: 'Follow claim' }),
    ).toBeVisible()
  },
}
export const Branch: Story = {
  args: { target: { kind: 'branch', ...branch, branchId: second.versionId } },
}
export const Citation: Story = {
  args: {
    target: { kind: 'citation', ...branch, url: 'https://example.org/paper' },
  },
}
export const Topic: Story = {
  args: { target: { kind: 'topic', tagId: 'memory', title: 'Memory' } },
}
