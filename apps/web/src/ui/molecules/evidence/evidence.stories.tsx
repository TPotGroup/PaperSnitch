import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { extract, thread } from '../../../mocks/discussions.ts'
import { first, second } from '../../../mocks/papers.ts'
import { Evidence } from './index.tsx'

const meta = {
  component: Evidence,
  args: {
    evidence: thread.discussion,
    titles: { [first.paperId]: first.title, [second.paperId]: second.title },
    onOpen: fn(),
  },
} satisfies Meta<typeof Evidence>
export default meta
type Story = StoryObj<typeof meta>
const checked = {
  paperId: first.paperId,
  versionId: first.versionId,
  firstPage: 8,
  lastPage: 8,
  quotation: 'Four participants withdrew',
  claim: second.paperId,
  review: {
    checks: [
      {
        title: second.title,
        url: 'https://example.org/study',
        kind: 'paper' as const,
        outcome: 'other' as const,
        locator: 'Methods',
        finding: 'The authors cite the sampling method.',
      },
    ],
  },
}
export const TwoPages: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('button', { name: 'Overlay images' }),
    ).toHaveAttribute('aria-expanded', 'false')
  },
}
export const CitationTrail: Story = {
  args: {
    evidence: {
      analyses: [],
      passages: [
        checked,
        {
          ...checked,
          review: {
            ...checked.review,
            via: { url: 'https://example.org/review', title: 'Review' },
          },
        },
      ],
    },
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('link', { name: 'Trace this claim in other papers' }),
    ).toHaveAttribute(
      'href',
      '/investigations?paper=' +
        first.paperId +
        '&claim=' +
        second.paperId +
        '#path',
    )
  },
}
export const Passages: Story = {
  play: async ({ canvas, userEvent, args }) => {
    const link = canvas.getByRole('link', { name: 'Page 8 · Table 2' })
    await expect(link).toHaveAttribute(
      'href',
      '/papers/' +
        first.paperId +
        '?version=' +
        first.versionId +
        '&page=8#reader',
    )
    await userEvent.click(link)
    await expect(args.onOpen).toHaveBeenCalledWith(
      thread.discussion.passages[1],
    )
  },
}
export const PairedAnalysis: Story = {
  args: {
    evidence: {
      passages: [],
      analyses: thread.replies.flatMap((reply) => reply.analyses),
    },
  },
  play: async ({ canvas, userEvent, args }) => {
    await expect(
      canvas.getByRole('heading', { name: 'Compare passages' }),
    ).toBeVisible()
    await expect(
      canvas.getByText(/Ellis and Vale report 100 completions/),
    ).toBeVisible()
    await expect(canvas.getByText(/94 completed the study/)).toBeVisible()
    await expect(
      canvas.queryByText(/wording|no text for page/),
    ).not.toBeInTheDocument()
    await expect(
      canvas.getByRole('heading', { name: 'Agent interpretation' }),
    ).toBeVisible()
    await userEvent.click(
      canvas.getByRole('link', { name: 'Page 8 · Table 2' }),
    )
    await expect(args.onOpen).toHaveBeenCalledWith(
      expect.objectContaining({ firstPage: 8, versionId: first.versionId }),
    )
  },
}
export const PageRange: Story = {
  args: {
    evidence: {
      passages: [
        {
          paperId: first.paperId,
          versionId: first.versionId,
          firstPage: 4,
          lastPage: 5,
          locator: 'Participant flow',
          quotation: 'Four participants withdrew',
          source: { ...extract(first, 5), status: 'match' },
        },
      ],
      analyses: [],
    },
  },
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByText(/This wording is on page 5/)).toBeVisible()
    const link = canvas.getByRole('link', { name: /Pages 4–5/ })
    await expect(link).toHaveAttribute(
      'href',
      expect.stringContaining('&page=5#reader'),
    )
    await userEvent.click(link)
    await expect(args.onOpen).toHaveBeenCalledWith(
      expect.objectContaining({ firstPage: 5, versionId: first.versionId }),
    )
  },
}

const claim = {
  paperId: first.paperId,
  versionId: first.versionId,
  firstPage: 8,
  lastPage: 8,
  locator: 'Table 2',
  quotation: 'All 100 participants completed the study.',
}

export const NoMatch: Story = {
  args: {
    evidence: {
      passages: [
        { ...claim, source: { ...extract(first, 8), status: 'no-match' } },
      ],
      analyses: [],
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/did not find this wording/)).toBeVisible()
    await expect(canvas.getByText(claim.quotation)).toBeVisible()
    await expect(canvas.getByText(/94 completed the study/)).toBeVisible()
    await expect(
      canvas.getByRole('link', { name: /Check the PDF/ }),
    ).toHaveAttribute(
      'href',
      '/api/papers/' +
        first.paperId +
        '/versions/' +
        first.versionId +
        '/pdf#page=8',
    )
  },
}

export const MissingExtract: Story = {
  args: {
    evidence: {
      passages: [
        {
          ...claim,
          firstPage: 7,
          lastPage: 7,
          source: { status: 'unavailable' },
        },
      ],
      analyses: [],
    },
  },
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByText(/no text for page 7/)).toBeVisible()
    await expect(canvas.getByText(claim.quotation)).toBeVisible()
    await userEvent.click(canvas.getByRole('link', { name: /Page 7/ }))
    await expect(args.onOpen).toHaveBeenCalledWith(
      expect.objectContaining({ firstPage: 7, versionId: first.versionId }),
    )
  },
}
