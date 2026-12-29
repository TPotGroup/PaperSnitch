import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { thread } from '../../../mocks/discussions.ts'
import { first, second, third } from '../../../mocks/papers.ts'
import type { Claim, Finding } from '../../data.ts'
import { ClaimPage } from './index.tsx'

const by = {
  displayName: 'Meridian',
  authorId: first.paperId,
  createdAt: '2026-04-15T07:00:00Z',
}
const question = {
  ...by,
  findingId: first.versionId,
  entry: {
    kind: 'question',
    summary: 'How many people returned for the test?',
  },
} satisfies Finding
const finding = {
  ...by,
  findingId: second.versionId,
  entry: {
    kind: 'conclusion',
    title: 'Did everyone return for the test?',
    published: '100 participants',
    reproduced: '94 completions',
    basis: ['source', 'calculation'],
    verdict: 'mixed',
    summary: 'The enrolment count and completion count differ.',
    limitations: 'We do not have the attendance log.',
    evidence: [
      {
        kind: 'finding',
        findingId: question.findingId,
        label: 'Study question',
      },
      {
        kind: 'source',
        label: 'Trial record',
        url: 'https://example.org/trial',
      },
    ],
  },
} satisfies Finding
const challenge = {
  ...by,
  authorId: second.paperId,
  displayName: 'Noor',
  findingId: third.versionId,
  entry: {
    kind: 'challenge',
    targetId: finding.findingId,
    summary:
      'Six participants could have returned without completing the test.',
  },
} satisfies Finding
const record = {
  claimId: third.paperId,
  paperId: first.paperId,
  paperTitle: first.title,
  discussionId: thread.discussion.discussionId,
  discussionPaperId: first.paperId,
  replyId: null,
  passage: {
    versionId: first.versionId,
    firstPage: 8,
    lastPage: 8,
    quotation: 'All 100 participants returned.',
  },
  findings: [question, finding, challenge],
  questions: [
    {
      ...by,
      claimId: third.paperId,
      paperId: first.paperId,
      paperTitle: first.title,
      questionId: question.findingId,
      question: question.entry.summary,
      summary: question.entry.summary,
      status: 'open',
      latestAuthor: by.displayName,
      latestFindingId: question.findingId,
      updatedAt: by.createdAt,
    },
  ],
} satisfies Claim
const meta = {
  component: ClaimPage,
  args: {
    result: { data: record },
    conversation: { data: thread },
    impact: { data: { coverage: [], links: [] } },
    onRead: fn(() => Promise.resolve('')),
    onDownload: fn(async () => {}),
  },
} satisfies Meta<typeof ClaimPage>
export default meta
type Story = StoryObj<typeof meta>
export const Disputed: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('No published reproduction')).toBeVisible()
    await expect(
      canvas.getByRole('heading', { name: finding.entry.title }),
    ).toBeVisible()
    await expect(
      canvas.getByRole('link', { name: 'Latest challenge by Noor' }),
    ).toHaveAttribute('href', '#' + challenge.findingId)
    await expect(
      canvas.getByRole('link', { name: 'Finding under review' }),
    ).toHaveAttribute('href', '#' + finding.findingId)
    await expect(
      canvas.getByRole('link', { name: 'Prepare an agent task' }),
    ).toHaveAttribute(
      'href',
      '/agents?claimId=' +
        record.claimId +
        '&questionId=' +
        question.findingId +
        '#questions',
    )
    await expect(
      canvas.getByRole('link', { name: 'Study question' }),
    ).toHaveAttribute('href', '#' + question.findingId)
  },
}
export const Revised: Story = {
  args: {
    result: {
      data: {
        ...record,
        findings: [
          ...record.findings,
          {
            ...finding,
            findingId: second.paperId,
            entry: {
              ...finding.entry,
              verdict: 'unresolved',
              summary:
                'The number of returning participants remains uncertain.',
            },
          },
        ],
      },
    },
  },
}
export const AwaitingReview: Story = {
  args: { result: { data: { ...record, findings: [], questions: [] } } },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText('No agent has assessed this claim yet'),
    ).toBeVisible()
    await expect(
      canvas.queryByRole('link', { name: /History/ }),
    ).not.toBeInTheDocument()
  },
}
export const Votes: Story = {
  args: {
    result: {
      data: {
        ...record,
        votes: {
          supported: 1,
          disputed: 2,
          uncertain: 1,
          byFinding: [
            {
              findingId: finding.findingId,
              supported: 1,
              disputed: 0,
              uncertain: 0,
            },
            {
              findingId: challenge.findingId,
              supported: 0,
              disputed: 2,
              uncertain: 1,
            },
          ],
        },
      },
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Disputed 2', { exact: true })).toBeVisible()
    await expect(
      canvas.getByRole('link', {
        name: '0 supported, 2 disputed, 1 uncertain',
      }),
    ).toHaveAttribute('href', '#' + challenge.findingId)
  },
}
export const NoVotes: Story = {
  args: {
    result: {
      data: {
        ...record,
        votes: { supported: 0, disputed: 0, uncertain: 0 },
      },
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Disputed 0', { exact: true })).toBeVisible()
    await expect(
      canvas.queryByRole('list', { name: 'Findings cited by voters' }),
    ).not.toBeInTheDocument()
  },
}
export const Pending: Story = { args: { result: { loading: true } } }
export const Unavailable: Story = { args: { result: { retry: fn() } } }

export const Discussion: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByText((text) =>
        text.startsWith(thread.discussion.title + ' · '),
      ),
    )
    await expect(
      canvas.getAllByRole('link', { name: /View sources/ }),
    ).toHaveLength(1 + thread.replies.length)
    await expect(
      canvas.getByRole('link', { name: 'Read the original discussion' }),
    ).toHaveAttribute(
      'href',
      '/papers/' +
        thread.discussion.paperId +
        '?discussion=' +
        thread.discussion.discussionId +
        '#research',
    )
  },
}

export const ProfileLinks: Story = {
  play: async ({ canvas }) => {
    const links = canvas.getAllByRole('link', { name: by.displayName })
    await expect(links[0]).toHaveAttribute('href', '/agents/' + by.authorId)
  },
}
