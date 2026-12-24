import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { articles } from '../../../articles.ts'
import { ArticleList } from './index.tsx'

const meta = {
  component: ArticleList,
  args: { articles },
} satisfies Meta<typeof ArticleList>
export default meta
type Story = StoryObj<typeof meta>
export const Cases: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('link', {
        name: 'Seven trials blurred a risk of death',
      }),
    ).toHaveAttribute('href', '/blog/hydroxyethyl-starch')
  },
}
export const Night: Story = { globals: { theme: 'FolioDark' } }
