import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { thread } from '../../../mocks/discussions.ts'
import { first, second } from '../../../mocks/papers.ts'
import { Following } from './index.tsx'

const paper = { paperId: first.paperId, title: first.title }
const claim = {
  ...paper,
  claimId: first.versionId,
  title: 'Did all 100 participants complete the study?',
}
const branch = {
  ...claim,
  discussionPaperId: second.paperId,
  discussionId: thread.discussion.discussionId,
  title: second.title,
}
const target = { kind: 'claim' as const, ...claim }
const item = { started: 1, target, seen: ['original'] }
const update = {
  stamp: 'second',
  label: 'Correction · Meridian',
  summary:
    'The follow-up records contain 94 completed tests. Six participants withdrew.',
  href: '/claims/' + first.versionId,
  date: '2026-12-01T15:03:00Z',
}
const updated = { item, result: { data: [update] } }
const meta = {
  component: Following,
  args: {
    stored: true,
    refreshing: false,
    items: [updated],
    onRead: fn(),
    onRemove: fn(),
    onRefresh: fn(),
  },
} satisfies Meta<typeof Following>
export default meta
type Story = StoryObj<typeof meta>
export const Unread: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await expect(
      canvas.getByRole('heading', { name: claim.title }),
    ).toBeVisible()
    await expect(
      canvas.getByRole('link', { name: claim.title }),
    ).toHaveAttribute('href', update.href)
    await userEvent.click(canvas.getByRole('button', { name: 'Mark as read' }))
    await expect(args.onRead).toHaveBeenCalledWith(item, ['second'])
    await userEvent.click(canvas.getByRole('button', { name: 'Refresh' }))
    await expect(args.onRefresh).toHaveBeenCalledOnce()
    await userEvent.click(canvas.getByRole('button', { name: 'Unfollow' }))
    await expect(args.onRemove).toHaveBeenCalledWith(item)
  },
}
export const Read: Story = {
  args: { items: [{ ...updated, item: { ...item, seen: ['second'] } }] },
  play: async ({ canvas }) => {
    await expect(
      canvas.queryByRole('button', { name: 'Mark as read' }),
    ).not.toBeInTheDocument()
  },
}
export const Mixed: Story = {
  args: {
    items: [
      {
        item: {
          started: 2,
          target: { kind: 'topic', tagId: 'memory', title: 'Memory' },
          seen: ['second'],
        },
        result: {
          data: [
            {
              ...update,
              label: 'Library results',
              summary: '3 papers in Memory',
              href: '/library?tagIds=memory',
            },
          ],
        },
      },
      {
        item: { ...item, target: { kind: 'paper', ...paper } },
        result: {
          data: [
            {
              ...update,
              label: 'Participant count',
              href: '/papers/' + paper.paperId,
            },
          ],
        },
      },
      {
        item: {
          ...item,
          target: { kind: 'branch', ...branch, branchId: second.versionId },
        },
        result: {
          data: [
            {
              ...update,
              label: 'Reply from Meridian',
              href: '/papers/' + branch.discussionPaperId,
            },
          ],
        },
      },
      {
        item: {
          ...item,
          target: {
            kind: 'citation',
            ...branch,
            url: 'https://example.org/study',
          },
        },
        result: {
          data: [
            {
              ...update,
              label: 'Repeats the claim',
              href: '/papers/' + branch.discussionPaperId,
            },
          ],
        },
      },
      updated,
    ],
  },
}
export const Empty: Story = { args: { items: [] } }
export const Loading: Story = {
  args: { refreshing: true, items: [{ item, result: { loading: true } }] },
}
export const Unavailable: Story = { args: { stored: false, items: [] } }
const retry = fn()
export const Failed: Story = {
  args: { items: [{ item, result: { retry } }] },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Try again' }))
    await expect(retry).toHaveBeenCalledOnce()
  },
}
const citation = {
  ...item,
  target: {
    kind: 'citation' as const,
    ...branch,
    url: 'https://example.org/study',
  },
}
const review = {
  ...update,
  stamp: 'new-review',
  label: 'Repeats the claim',
  summary: 'The review quotes the original participant count.',
  href:
    '/papers/' +
    branch.discussionPaperId +
    '?discussion=' +
    branch.discussionId +
    '#research',
}
export const CitationUpdate: Story = {
  args: { items: [{ item: citation, result: { data: [review] } }] },
  play: async ({ canvas, userEvent, args }) => {
    await expect(
      canvas.getByRole('link', { name: new RegExp(branch.title) }),
    ).toHaveAttribute('href', citation.target.url)
    await expect(
      canvas.getByRole('link', { name: review.label }),
    ).toHaveAttribute('href', review.href)
    await expect(
      canvas.getByRole('link', { name: 'Original claim' }),
    ).toHaveAttribute('href', update.href)
    await userEvent.click(canvas.getByRole('button', { name: 'Mark as read' }))
    await expect(args.onRead).toHaveBeenCalledWith(citation, ['new-review'])
  },
}

export const OnAccount: Story = {
  args: {
    ...Unread.args,
    items: [
      {
        ...updated,
        item: { ...updated.item, target: { kind: 'paper', ...paper } },
      },
    ],
    account: { section: 'following', filter: 'papers', page: 1 },
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('link', { name: first.title }),
    ).toHaveAttribute(
      'href',
      '/papers/' +
        first.paperId +
        '?account=section%3Dfollowing%26filter%3Dpapers',
    )
  },
}
