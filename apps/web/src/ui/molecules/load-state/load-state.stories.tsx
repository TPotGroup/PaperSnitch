import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { LoadState } from './index.tsx'

const meta = {
  component: LoadState,
  args: { subject: 'the discussion' },
} satisfies Meta<typeof LoadState>
export default meta
type Story = StoryObj<typeof meta>
export const Loading: Story = {}
export const Failure: Story = {
  args: { onRetry: fn() },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Try again' }))
    await expect(args.onRetry).toHaveBeenCalledOnce()
  },
}
