import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { categories, original, papers, tags } from '../../../mocks/papers.ts'
import { Library } from './index.tsx'

const meta = {
  component: Library,
  args: {
    catalogue: { data: { tags, categories } },
    results: { data: { papers } },
    filters: {},
    onChange: fn(),
  },
} satisfies Meta<typeof Library>
export default meta
type Story = StoryObj<typeof meta>
export const Results: Story = {
  play: async ({ canvas, args, userEvent }) => {
    await userEvent.selectOptions(
      canvas.getByRole('combobox', { name: 'Add a tag' }),
      'memory',
    )
    await expect(args.onChange).toHaveBeenCalledWith(
      expect.objectContaining({ tagIds: ['memory'] }),
      false,
    )
  },
}
export const NoMatch: Story = {
  args: {
    filters: { title: 'Episodic encoding' },
    results: { data: { papers: [] } },
  },
}
export const Empty: Story = {
  args: { results: { data: { papers: [] } } },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('link', { name: 'Import a paper' }),
    ).toHaveAttribute('href', '/imports')
  },
}
export const Loading: Story = { args: { results: { loading: true } } }
export const Failure: Story = { args: { results: { retry: fn() } } }
export const LongTitle: Story = {
  args: {
    results: {
      data: {
        papers: [
          {
            title:
              'The distribution of delayed recall scores in adults after sleep deprivation across multiple independent study populations',
            paperId: original,
            authors: [
              'Mira Ellis',
              'Theo Vale',
              'Jana Alvarez',
              'Noah Vandenberg',
              'Maryam Arif',
              'Lei Min',
              'Sonja Davies',
              'Elise Beaumont',
            ],
            year: null,
            tagIds: ['memory', 'review'],
          },
        ],
        nextCursor: original,
      },
    },
  },
}
