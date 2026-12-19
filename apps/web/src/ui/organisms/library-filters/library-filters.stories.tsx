import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { categories, tags } from '../../../mocks/papers.ts'
import { LibraryFilters } from './index.tsx'

const meta = {
  component: LibraryFilters,
  args: {
    catalogue: { categories, tags },
    filters: {},
    onChange: fn(),
    onSearch: fn(),
  },
} satisfies Meta<typeof LibraryFilters>
export default meta
type Story = StoryObj<typeof meta>
export const Search: Story = {
  play: async ({ canvas, userEvent, args }) => {
    const title = canvas.getByRole('searchbox')
    await userEvent.type(title, 'Sleep{Enter}')
    await expect(args.onChange).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Sleep' }),
      false,
    )
    await userEvent.click(canvas.getByRole('button', { name: 'Clear search' }))
    await expect(title).toHaveValue('')
  },
}
export const Multiple: Story = {
  args: {
    filters: {
      title: 'Sleep',
      categoryId: 'neuroscience',
      tagIds: ['memory', 'review'],
      year: 2006,
    },
    counts: {
      categoryCounts: { neuroscience: 1 },
      tagCounts: { memory: 1, review: 1 },
      withoutTagCounts: { memory: 1, review: 1 },
    },
  },
  play: async ({ canvas, userEvent, args }) => {
    await expect(
      canvas.getByRole('option', { name: /Cognition \(0\)/ }),
    ).toBeInTheDocument()
    await userEvent.click(
      canvas.getByRole('button', { name: 'Remove Memory (1)' }),
    )
    await expect(args.onChange).toHaveBeenCalledWith(
      { ...args.filters, tagIds: ['review'], cursor: undefined },
      false,
    )
  },
}
export const BroaderSearch: Story = {
  args: { filters: { title: 'pairs', broaden: 'abstract', year: 1998 } },
  play: async ({ canvas, userEvent, args }) => {
    const toggle = canvas.getByRole('checkbox', {
      name: 'Also search abstracts',
    })
    await expect(toggle).toBeChecked()
    await userEvent.click(toggle)
    await expect(args.onChange).toHaveBeenCalledWith(
      { title: 'pairs', year: 1998, broaden: undefined, cursor: undefined },
      false,
    )
  },
}
export const ExactReference: Story = {
  args: { filters: { title: 'https://doi.org/10.1234/recall.1998' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Exact identifier search')).toBeVisible()
    await expect(canvas.queryByRole('checkbox')).not.toBeInTheDocument()
  },
}
