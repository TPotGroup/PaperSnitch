import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { articles } from '../../../articles.ts'
import { Blog } from './index.tsx'

const meta = {
  component: Blog,
  args: { articles },
} satisfies Meta<typeof Blog>
export default meta
type Story = StoryObj<typeof meta>
export const AllArticles: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('listitem')).toHaveLength(articles.length)
  },
}
export const Night: Story = { globals: { theme: 'FolioDark' } }
