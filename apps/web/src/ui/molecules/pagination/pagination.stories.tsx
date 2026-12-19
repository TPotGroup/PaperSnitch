import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { original, review } from '../../../mocks/papers.ts'
import { Pagination } from './index.tsx'

const meta = {
  component: Pagination,
  args: { previous: original, next: review, onPage: fn() },
} satisfies Meta<typeof Pagination>
export default meta
type Story = StoryObj<typeof meta>
export const Middle: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Next page' }))
    await expect(args.onPage).toHaveBeenCalledWith(review)
  },
}
export const Last: Story = { args: { next: undefined } }
