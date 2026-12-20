import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { links } from '../../../mocks/discussions.ts'
import { first, second, third } from '../../../mocks/papers.ts'
import { Impact } from './index.tsx'

const base = links.find((link) => link.kind === 'analysis')
if (!base) throw Error('Missing comparison')
const passage = { ...base.to, quotation: '100 adults completed the test' }
const source = {
  status: 'match' as const,
  text: passage.quotation,
  page: 8,
  startsMidPage: false,
  endsMidPage: false,
}
const origin = {
  discussionPaperId: base.discussionPaperId,
  discussionId: base.discussionId,
  replyId: base.replyId,
}
const claim = {
  ...origin,
  claimId: base.id,
  paperId: base.toPaperId,
  paperTitle: first.title,
  passage,
  source,
  findings: [],
  questions: [],
}
const direct = {
  ...base,
  to: passage,
  relation: 'repeats',
  explanation: 'The later paper repeats the count of 100 adults.',
  trace: {
    depth: 1,
    fromTitle: second.title,
    toTitle: first.title,
    status: 'candidate' as const,
    responses: [],
  },
  sources: { from: { ...source, page: 12 }, to: source },
}
const check = {
  title: 'Memory during sleep',
  url: 'https://example.org/memory',
  kind: 'paper' as const,
  outcome: 'repeats' as const,
  locator: 'Results, page 7',
  finding: 'The same participant count appears in both papers.',
}
const review = {
  ...origin,
  id: third.versionId,
  paperId: claim.paperId,
  paperTitle: first.title,
  passage,
  source,
  checks: [check],
}
const nested = {
  ...review,
  id: second.versionId,
  via: { url: 'https://example.org/overview', title: 'Sleep overview' },
  checks: [
    {
      ...check,
      outcome: 'mentions' as const,
      finding: 'The author describes the original study in passing.',
    },
  ],
}
const data = {
  coverage: [],
  links: [direct],
  impact: { claim: claim.claimId, truncated: false, reviews: [review, nested] },
}
const meta = {
  component: Impact,
  args: { claim, result: { data } },
} satisfies Meta<typeof Impact>
export default meta
type Story = StoryObj<typeof meta>
export const Evidence: Story = {
  play: async ({ canvas, userEvent }) => {
    await expect(
      canvas.getByText('3 checks · 1 library paper · 1 external URL'),
    ).toBeVisible()
    await expect(
      canvas.getByRole('button', { name: 'Repeats 2' }),
    ).toBeEnabled()
    await userEvent.click(
      canvas.getByRole('button', { name: 'Mentions only 1' }),
    )
    await userEvent.click(canvas.getByText(check.title))
    await expect(
      canvas.getByRole('link', { name: /Sleep overview/ }),
    ).toHaveAttribute('href', nested.via.url)
    await expect(
      canvas.getByRole('link', { name: 'Read discussion' }),
    ).toHaveAttribute('href', expect.stringContaining(base.discussionId))
    await userEvent.type(canvas.getByRole('searchbox'), 'unrelated')
    await userEvent.click(canvas.getByRole('button', { name: 'Clear filters' }))
    await expect(canvas.getByRole('button', { name: 'All 3' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  },
}
export const Uncertain: Story = {
  args: {
    result: {
      data: {
        ...data,
        links: [
          { ...direct, trace: { ...direct.trace, status: 'unknown' } },
          {
            ...direct,
            id: third.paperId,
            to: { ...passage, quotation: 'Another result' },
          },
        ],
        impact: {
          claim: claim.claimId,
          truncated: true,
          reviews: [{ ...review, source: { status: 'unavailable' } }],
        },
      },
    },
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('button', { name: 'Repeats 0' }),
    ).toBeDisabled()
    await expect(
      canvas.getByRole('button', { name: 'Unclear 1' }),
    ).toBeEnabled()
  },
}
export const More: Story = {
  args: {
    result: {
      data: {
        ...data,
        impact: {
          ...data.impact,
          reviews: [
            {
              ...review,
              checks: (
                [
                  'other',
                  'screened',
                  'relies',
                  'conclusion',
                  'calculation',
                  'independent',
                ] as const
              ).map((outcome) => ({
                ...check,
                title: 'Study of ' + outcome,
                url: check.url + '/' + outcome,
                outcome,
              })),
            },
          ],
        },
      },
    },
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Show 2 more' }))
    await expect(canvas.getByText('Study of screened')).toBeVisible()
  },
}
export const Loading: Story = { args: { result: { loading: true } } }
export const Failed: Story = { args: { result: { retry: fn() } } }
export const Empty: Story = {
  args: { result: { data: { coverage: [], links: [] } } },
}
