import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { Footer } from './index.tsx'

const meta = {
  component: Footer,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof Footer>
export default meta
type Story = StoryObj<typeof meta>

export const Light: Story = {
  play: async ({ canvas }) => {
    const repository = 'https://github.com/TPotGroup/PaperSnitch'
    await expect(
      canvas.getByRole('link', { name: 'View on GitHub' }),
    ).toHaveAttribute('href', repository)
    await expect(
      canvas.getByRole('link', { name: 'AGPL-3.0 licence' }),
    ).toHaveAttribute('href', repository + '/blob/main/LICENSE')
  },
}
export const Dark: Story = { globals: { theme: 'FolioDark' } }
