import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { ClaimSpread } from './index.tsx'

const meta = { component: ClaimSpread } satisfies Meta<typeof ClaimSpread>
export default meta
type Story = StoryObj<typeof meta>
export const Spread: Story = {}
export const Replayed: Story = {
  play: async ({ canvas, userEvent }) => {
    const button = canvas.getByRole('button', { name: 'Play again' })
    await userEvent.click(button)
    await expect(button).toHaveFocus()
    await expect(canvas.getByText(/All twelve still repeat/)).toBeVisible()
  },
}
export const Night: Story = { globals: { theme: 'FolioDark' } }
