import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { ClaimSpread } from './index.tsx'

const meta = { component: ClaimSpread } satisfies Meta<typeof ClaimSpread>
export default meta
type Story = StoryObj<typeof meta>
export const Spread: Story = {}
export const OpenEvidence: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByText('Evidence for Original treatment trial (retracted)'),
    )
    await expect(
      canvas.getByText(
        'The review used a result from this retracted trial in its estimate.',
      ),
    ).toBeVisible()
    await expect(canvas.getByText('Citation only')).toBeVisible()
  },
}
export const Night: Story = { globals: { theme: 'FolioDark' } }
