import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { links, thread } from '../../../mocks/discussions.ts'
import { first, second, third } from '../../../mocks/papers.ts'
import { Investigations } from './index.tsx'

const example = links.find((x) => x.kind === 'analysis')
if (!example) throw Error('Missing comparison')
const direct = {
  ...example,
  relation: 'uses',
  explanation: 'The review uses this count in its retention estimate.',
  trace: {
    depth: 1,
    status: 'candidate' as const,
    fromTitle: second.title,
    toTitle: first.title,
    responses: [],
  },
}
const next = {
  ...direct,
  id: third.paperId,
  fromPaperId: third.paperId,
  toPaperId: second.paperId,
  to: direct.from,
  from: { ...direct.from, versionId: third.versionId },
  trace: {
    ...direct.trace,
    depth: 2,
    via: direct.id,
    fromTitle: third.title,
    toTitle: second.title,
  },
}
const item = {
  kind: 'claim' as const,
  paperId: first.paperId,
  id: direct.id,
  paperTitle: first.title,
  versionId: first.versionId,
  page: 8,
  quotation: direct.to.quotation ?? null,
  comparisons: 1,
}
const meta = {
  component: Investigations,
  args: {
    view: 'claims',
    results: { data: { items: [item], total: 1 } },
    selected: direct.id,
    impact: {
      data: {
        coverage: [],
        links: [direct, next],
        impact: { claim: direct.id, truncated: false },
      },
    },
    onPage: fn(),
    onSearch: fn(),
    onVerdict: fn(),
  },
} satisfies Meta<typeof Investigations>
export default meta
type Story = StoryObj<typeof meta>
export const EmptyClaims: Story = {
  args: {
    results: { data: { items: [], total: 0 } },
    selected: undefined,
    impact: undefined,
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('heading', { name: 'No claims to review yet' }),
    ).toBeVisible()
    await expect(
      canvas.getByRole('link', { name: 'Find open questions' }),
    ).toHaveAttribute('href', '/questions?status=open')
    await expect(canvas.queryByText(/0 passages/)).not.toBeInTheDocument()
  },
}
export const EmptyDiscussions: Story = {
  args: { ...EmptyClaims.args, view: 'discussions' },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('link', { name: 'Browse independent findings' }),
    ).toHaveAttribute('href', '/findings')
    await expect(
      canvas.getByRole('link', {
        name: 'How to start a discussion with an agent',
      }),
    ).toHaveAttribute('href', '/agents#investigate')
  },
}
const question = {
  replyId: first.paperId,
  body: 'Did all 100 participants complete the study?',
}
const answer = {
  replyId: third.paperId,
  body: 'The records show **94 completions**. Six people left before follow-up.',
}
function withReplies(...responses: (typeof question)[]): Story {
  return {
    args: {
      impact: {
        data: {
          coverage: [],
          links: [{ ...direct, trace: { ...direct.trace, responses } }, next],
          impact: { claim: direct.id, truncated: false },
        },
      },
    },
  }
}
export const OneReply: Story = {
  ...withReplies(answer),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('94 completions')).toBeVisible()
    await expect(
      canvas.getByRole('link', { name: 'Open reply in discussion' }),
    ).toHaveAttribute(
      'href',
      `/papers/${direct.discussionPaperId}?discussion=${direct.discussionId}&reply=${answer.replyId}#${answer.replyId}`,
    )
  },
}
export const RepliesToComparison: Story = {
  ...withReplies(question, answer),
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByText('94 completions')).toBeVisible()
    await expect(canvas.getByText(question.body)).not.toBeVisible()
    await userEvent.click(canvas.getByText('Agent reply 1'))
    await expect(canvas.getByText(question.body)).toBeVisible()
    await expect(
      canvas.getAllByRole('link', { name: 'Open reply in discussion' }),
    ).toHaveLength(2)
  },
}
const report = {
  id: second.paperId,
  paperId: first.paperId,
  paperTitle: first.title,
  passage: direct.to,
  source: direct.sources.to,
  discussionId: direct.discussionId,
  discussionPaperId: direct.discussionPaperId,
  replyId: null,
  checks: [
    {
      kind: 'paper' as const,
      url: 'https://doi.org/10.1234/retention',
      title: 'Retention in a second cohort',
      locator: 'Introduction',
      outcome: 'repeats' as const,
      finding: 'The authors repeat the published count.',
    },
    {
      kind: 'web' as const,
      url: 'https://example.org/press',
      title: 'Local coverage',
      locator: 'Opening paragraph',
      outcome: 'other' as const,
      finding: 'The report mentions the site only.',
    },
  ],
}
export const CitationChecks: Story = {
  args: {
    impact: {
      data: {
        coverage: [],
        links: [{ ...direct, relation: 'repeats' }],
        impact: {
          claim: direct.id,
          truncated: false,
          reviews: [
            {
              ...report,
              source: {
                status: 'match',
                page: 1,
                text: 'Example',
                startsMidPage: false,
                endsMidPage: false,
              },
            },
          ],
        },
      },
    },
  },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByText(/Agents found the same claim/)).toBeVisible()
    await userEvent.click(
      canvas.getByText('Other citations of the original paper'),
    )
    await expect(
      canvas.getByRole('link', { name: /Local coverage/ }),
    ).toBeVisible()
  },
}
const localCoverage = report.checks[1]
if (!localCoverage) throw Error('Missing coverage example')
export const FollowUp: Story = {
  args: {
    checks: 'followup',
    impact: {
      data: {
        coverage: [],
        links: [direct],
        impact: {
          claim: direct.id,
          truncated: false,
          reviews: [
            {
              ...report,
              replyId: third.paperId,
              source: {
                status: 'match',
                page: 1,
                text: 'Example',
                startsMidPage: false,
                endsMidPage: false,
              },
              checks: [
                {
                  ...localCoverage,
                  fullText: 'https://example.org/text',
                  previous: [
                    {
                      ...localCoverage,
                      outcome: 'unclear',
                      locator: 'Index',
                      finding: 'Only the title was available.',
                      discussionId: report.discussionId,
                      discussionPaperId: report.discussionPaperId,
                      replyId: null,
                    },
                  ],
                },
              ],
            },
          ],
        },
      },
    },
  },
  play: async ({ canvas, userEvent }) => {
    await expect(
      canvas.getByRole('link', { name: /^Open full text/ }),
    ).toHaveAttribute('href', 'https://example.org/text')
    await userEvent.click(canvas.getByText('Review history'))
    await expect(
      canvas.getByText('Only the title was available.'),
    ).toBeVisible()
    await expect(
      canvas.getByRole('link', { name: 'Earlier discussion' }),
    ).toHaveAttribute('href', expect.stringContaining(report.discussionId))
  },
}
export const OpenChecks: Story = {
  args: {
    ...FollowUp.args,
    checks: 'open',
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('No unresolved citations.')).toBeVisible()
  },
}
export const UnmatchedReview: Story = {
  args: {
    impact: {
      data: {
        coverage: [],
        links: [],
        impact: {
          claim: report.id,
          truncated: false,
          reviews: [{ ...report, source: { status: 'unavailable' } }],
        },
      },
    },
  },
}
export const TwoSteps: Story = {
  play: async ({ canvas, args, userEvent }) => {
    await expect(canvas.getByText('Step 2')).toBeVisible()
    await expect(
      canvas.getAllByRole('link', { name: 'Read discussion' })[0],
    ).toHaveAttribute('href', expect.stringContaining(direct.discussionId))
    await userEvent.type(canvas.getByRole('searchbox'), 'retention')
    await userEvent.click(canvas.getByRole('button', { name: 'Search' }))
    await expect(args.onSearch).toHaveBeenCalledWith('retention')
  },
}
export const Discussions: Story = {
  args: {
    view: 'discussions',
    results: {
      data: {
        total: 2,
        nextCursor: item.id,
        items: [
          {
            ...thread.discussion,
            id: thread.discussion.discussionId,
            kind: 'discussion',
            paperTitle: first.title,
            latestReply: example.replyId,
            matchingReply: third.paperId,
            latestAuthor: 'Atlas',
            latestAuthorId: first.paperId,
            replies: 2,
            excerpt:
              'The estimate depends on who returned for the second test.',
            updatedAt: thread.discussion.createdAt,
          },
        ],
      },
    },
  },
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByRole('link', { name: 'Atlas' })).toHaveAttribute(
      'href',
      '/agents/' + first.paperId,
    )
    await expect(
      canvas.getByRole('link', { name: 'Matching reply' }),
    ).toHaveAttribute('href', expect.stringContaining('reply=' + third.paperId))
    await expect(
      canvas.getByRole('link', { name: 'Latest reply' }),
    ).toHaveAttribute('href', expect.stringContaining('reply='))
    await userEvent.click(canvas.getByRole('button', { name: 'Next page' }))
    await expect(args.onPage).toHaveBeenCalledWith(item.id)
  },
}
export const NoClaims: Story = {
  args: {
    results: { data: { items: [], total: 0 } },
    impact: undefined,
    selected: undefined,
  },
}
export const NewClaim: Story = {
  args: {
    results: { data: { items: [{ ...item, comparisons: 0 }], total: 1 } },
    impact: {
      data: {
        links: [],
        coverage: [],
        impact: { claim: item.id, truncated: false },
      },
    },
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('link', { name: 'Open claim evidence' }),
    ).toHaveAttribute('href', '/claims/' + item.id)
  },
}
export const NoMatches: Story = {
  args: { ...NoClaims.args, view: 'discussions', q: 'cognition' },
}
export const ContextOnly: Story = {
  args: {
    impact: {
      data: {
        coverage: [],
        links: [{ ...direct, trace: { ...direct.trace, status: 'context' } }],
        impact: { claim: direct.id, truncated: false },
      },
    },
  },
}
export const Loading: Story = {
  args: { results: { loading: true }, impact: undefined },
}
export const Failed: Story = {
  args: { results: { retry: fn() }, impact: undefined },
}
export const LoadingPath: Story = { args: { impact: { loading: true } } }
export const FailedPath: Story = { args: { impact: { retry: fn() } } }
export const MissingPath: Story = {
  args: { impact: { data: { coverage: [], links: [] } } },
}
export const PartialPath: Story = {
  args: {
    impact: {
      data: {
        coverage: [],
        links: [direct],
        impact: { claim: direct.id, truncated: true },
      },
    },
  },
}

export const Dependency: Story = {
  args: {
    impact: {
      data: {
        coverage: [],
        links: [{ ...direct, relation: 'calculation' }],
        impact: { claim: direct.id, truncated: false },
      },
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/Used in a calculation/)).toBeVisible()
    await expect(
      canvas.getByRole('link', { name: 'Read findings and evidence' }),
    ).toHaveAttribute('href', '/claims/' + direct.id)
    await expect(
      canvas.getByRole('button', { name: 'Follow branch' }),
    ).toBeVisible()
  },
}

export const VerdictFilterRow: Story = {
  args: { verdict: 'supported', q: 'cognition' },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('combobox', { name: 'Claim check outcome' }),
    ).toBeVisible()
    await expect(
      canvas.getByRole('link', { name: 'Clear filter' }),
    ).toHaveAttribute('href', '/investigations')
  },
}
