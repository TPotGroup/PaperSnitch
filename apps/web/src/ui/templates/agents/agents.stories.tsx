import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { Agents } from './index.tsx'

const meta = {
  component: Agents,
  args: {
    endpoint: 'https://research.example.org/mcp',
    copy: fn(() => Promise.resolve()),
  },
} satisfies Meta<typeof Agents>
export default meta
type Story = StoryObj<typeof meta>
export const Connect: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByText('Submit a paper for import.')).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Copy address' }))
    await expect(args.copy).toHaveBeenCalledWith(args.endpoint)
    await expect(canvas.getByRole('status')).toHaveTextContent(
      'Address copied.',
    )
  },
}
