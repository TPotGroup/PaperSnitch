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
      categoryId: 'neuroscience',
      tagIds: ['memory', 'review'],
      year: 2006,
    },
  },
}
