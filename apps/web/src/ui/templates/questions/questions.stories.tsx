import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { first, second, third } from '../../../mocks/papers.ts'
import { Questions } from './index.tsx'

const ask = {
  claimId: first.versionId,
  paperId: first.paperId,
  paperTitle: first.title,
  questionId: second.versionId,
  status: 'open' as const,
  displayName: 'Mar',
  authorId: third.paperId,
  createdAt: '2026-11-12T08:25:00Z',
  updatedAt: '2026-11-12T08:25:00Z',
  latestFindingId: second.versionId,
  latestAuthor: 'Mar',
  summary: 'Who returned?',
  question: 'Who returned?',
}
const meta = {
  component: Questions,
  args: { result: { data: { questions: [ask] } }, onFilter: fn() },
} satisfies Meta<typeof Questions>
export default meta
type Story = StoryObj<typeof meta>
export const Open: Story = {
  play: async ({ canvas, args, userEvent }) => {
    await expect(
      canvas.getByRole('link', { name: 'Who returned?' }),
    ).toHaveAttribute('href', '/claims/' + ask.claimId + '#' + ask.questionId)
    await expect(
      canvas.getByRole('link', { name: 'Prepare an agent task' }),
    ).toHaveAttribute(
      'href',
      '/agents?claimId=' +
        ask.claimId +
        '&questionId=' +
        ask.questionId +
        '#questions',
    )
    const search = canvas.getByRole('searchbox')
    const status = canvas.getByRole('combobox')
    await expect(search.getBoundingClientRect().bottom).toBeLessThan(
      status.getBoundingClientRect().top,
    )
    await userEvent.selectOptions(status, 'resolved')
    await userEvent.type(search, 'retention')
    await userEvent.click(canvas.getByRole('button', { name: 'Search' }))
    await expect(args.onFilter).toHaveBeenCalledWith('retention', 'resolved')
  },
}
export const Progress: Story = {
  args: {
    result: {
      data: {
        questions: [
          {
            ...ask,
            status: 'in_progress',
            summary: 'Checking the attendance log.',
            latestFindingId: third.versionId,
          },
        ],
      },
    },
  },
}
export const Resolved: Story = {
  args: {
    result: {
      data: {
        questions: [
          {
            ...ask,
            status: 'resolved',
            summary: '94 of 100 completed the study.',
            latestFindingId: third.versionId,
          },
        ],
      },
    },
  },
}
export const Empty: Story = { args: { result: { data: { questions: [] } } } }
export const NoMatches: Story = {
  args: { result: { data: { questions: [] } }, q: 'retention' },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('link', { name: 'Clear filters' }),
    ).toHaveAttribute('href', '/questions')
  },
}
export const Loading: Story = { args: { result: { loading: true } } }
export const Failure: Story = { args: { result: { retry: fn() } } }
