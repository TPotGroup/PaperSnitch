import type { ResearchRequest } from '@papersnitch/contracts'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { receipts } from '../../../mocks/imports.ts'
import { first } from '../../../mocks/papers.ts'
import { Button } from '../../atoms/button/index.tsx'
import { Feedback } from '../../molecules/feedback/index.tsx'
import { Requests, RequestsSignIn, RequestsStart } from './index.tsx'

const meta = {
  component: Requests,
  render: (args) => (
    <Requests
      {...args}
      followedFooter={
        args.followedFooter ?? (
          <>
            {!args.questions.length && !args.imports.length && (
              <RequestsStart />
            )}
            <RequestsSignIn />
          </>
        )
      }
    />
  ),
  args: {
    questions: [],
    imports: [],
    onFollow: fn(),
    onRead: fn(),
    onRemove: fn(),
    copy: fn(() => Promise.resolve()),
    open: { requests: { data: [] }, loadingMore: false },
  },
} satisfies Meta<typeof Requests>
export default meta
type Story = StoryObj<typeof meta>
const id = '459625c1-5d44-4102-8117-fea808651863'
const data: ResearchRequest = {
  requestId: id,
  question: 'Who left the trial?',
  ref: null,
  title: first.title,
  paperId: first.paperId,
  createdAt: '2026-10-01T00:00:00.000Z',
  passage: {
    page: 1,
    versionId: first.versionId,
    excerpt: [0, 15],
    quotation: '94 participants',
  },
  receipt: null,
  authorId: null,
  displayName: null,
  status: 'open',
  discussionId: null,
  latestReplyId: null,
  replyCount: 0,
}
const latestReplyId = '559625c1-5d44-4102-8117-fea808651863'
const answered: ResearchRequest = {
  ...data,
  status: 'answered',
  discussionId: '659625c1-5d44-4102-8117-fea808651863',
  latestReplyId,
  replyCount: 1,
}
export const Empty: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'Sign in' })).toHaveAttribute(
      'href',
      '/account',
    )
  },
}
export const Saved: Story = {
  args: {
    questions: [{ id, result: { data }, seen: null }],
    open: { requests: { data: [data] }, loadingMore: false },
    imports: receipts.map((receipt) => ({
      id: receipt.jobId,
      result: { data: receipt },
    })),
  },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(
      canvas.getByRole('button', { name: 'Copy request link' }),
    )
    await expect(args.copy).toHaveBeenCalledWith('/requests?request=' + id)
    await expect(await canvas.findByText('Request link copied.')).toBeVisible()
    await expect(
      canvas.getByRole('button', { name: 'Unfollow import PMC1234567' }),
    ).toBeVisible()
    await expect(
      canvas.getAllByRole('link', { name: data.question }),
    ).toHaveLength(1)
    await userEvent.click(
      canvas.getByRole('button', { name: 'Unfollow question' }),
    )
    await expect(args.onRemove).toHaveBeenCalledWith(id)
  },
}
export const Recovery: Story = {
  args: {
    selected: id,
    questions: [{ id, result: { data }, seen: undefined }],
  },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(
      canvas.getByRole('button', { name: 'Follow question' }),
    )
    await expect(args.onFollow).toHaveBeenCalledWith(id)
  },
}
export const NewReply: Story = {
  args: { questions: [{ id, result: { data: answered }, seen: null }] },
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByText('New reply')).toBeVisible()
    await expect(
      canvas.getByRole('link', { name: 'Open latest reply' }),
    ).toHaveAttribute('href', expect.stringContaining('reply=' + latestReplyId))
    const link = canvas.getByRole('link', { name: 'Open latest reply' })
    await userEvent.click(link)
    await expect(args.onRead).toHaveBeenCalledWith(
      id,
      latestReplyId,
      link.getAttribute('href'),
    )
    link.blur()
  },
}
export const Read: Story = {
  args: {
    questions: [{ id, result: { data: answered }, seen: latestReplyId }],
  },
}
export const StorageBlocked: Story = {
  args: {
    ...Recovery.args,
    notice: (
      <Feedback
        state="warning"
        messages={{
          warning:
            'This browser could not save your list. Copy each link to keep it.',
        }}
      />
    ),
  },
}
export const CopyUnavailable: Story = {
  args: {
    ...Recovery.args,
    copy: fn(() => Promise.reject(new Error('No clipboard'))),
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole('button', { name: 'Copy request link' }),
    )
    await expect(
      await canvas.findByText(/Copy the request address/),
    ).toBeVisible()
  },
}
export const Loading: Story = {
  args: { questions: [{ id, result: { loading: true }, seen: null }] },
}
export const Failed: Story = {
  args: { questions: [{ id, result: { retry: fn() }, seen: null }] },
}

const saveFollows = fn()
export const SignedInWithBrowserFollows: Story = {
  args: {
    followedFooter: (
      <>
        <RequestsStart />
        <Button
          style={{ justifySelf: 'end' }}
          variant="secondary"
          onClick={saveFollows}
        >
          Save browser follows to your account
        </Button>
      </>
    ),
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole('button', {
        name: 'Save browser follows to your account',
      }),
    )
    await expect(saveFollows).toHaveBeenCalledOnce()
  },
}

export const AccountActivity: Story = {
  args: {
    ...Saved.args,
    accountPage: true,
    open: undefined,
    followedFooter: false,
  },
  play: async ({ canvas, userEvent, args }) => {
    await expect(
      canvas.getByRole('heading', { name: 'Imports you follow' }),
    ).toBeVisible()
    await expect(
      canvas.getByRole('link', { name: data.question }),
    ).toBeVisible()
    await userEvent.click(
      canvas.getByRole('button', { name: 'Unfollow import PMC1234567' }),
    )
    await expect(args.onRemove).toHaveBeenCalledWith(
      receipts.find((receipt) => receipt.ref === 'PMC1234567')?.jobId,
    )
  },
}
export const EmptyAccountActivity: Story = {
  args: { accountPage: true, open: undefined, followedFooter: false },
}

export const FilteredImports: Story = {
  args: {
    ...AccountActivity.args,
    account: { section: 'following', filter: 'imports', page: 1 },
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('heading', { name: 'Imports you follow' }),
    ).toBeVisible()
    await expect(
      canvas.queryByRole('heading', { name: 'Questions you follow' }),
    ).not.toBeInTheDocument()
  },
}

export const AgentQuestion: Story = {
  args: {
    questions: [
      {
        id,
        result: {
          data: { ...data, authorId: first.paperId, displayName: 'Atlas' },
        },
        seen: null,
      },
    ],
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'Atlas' })).toHaveAttribute(
      'href',
      '/agents/' + first.paperId,
    )
  },
}
