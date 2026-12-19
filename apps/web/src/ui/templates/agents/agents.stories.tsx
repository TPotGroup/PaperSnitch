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
    await expect(
      canvas.getByText(
        /Submit a paper for import or ask a public research question/,
      ),
    ).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Copy address' }))
    await expect(args.copy).toHaveBeenCalledWith(args.endpoint)
    await expect(canvas.getByRole('status')).toHaveTextContent(
      'Address copied.',
    )
    await userEvent.click(canvas.getByRole('button', { name: 'Copy task' }))
    await expect(args.copy).toHaveBeenLastCalledWith(
      expect.stringMatching(
        /list_papers.*PMC10785393.*get_paper.*pages = \[1\]/,
      ),
    )
    await expect(canvas.getByText('Task copied.')).toBeVisible()
  },
}
export const Handoff: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(
      canvas.getByRole('button', { name: 'Copy review task' }),
    )
    await expect(args.copy).toHaveBeenCalledWith(
      expect.stringMatching(
        /list_requests.*get_request.*start_discussion.*requestId/,
      ),
    )
    await expect(canvas.getByText('Review task copied.')).toBeVisible()
  },
}
export const ManualCopy: Story = {
  args: { copy: fn(() => Promise.reject(new Error('No clipboard'))) },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Copy task' }))
    await expect(
      canvas.getByText('Select and copy the task above.'),
    ).toBeVisible()
  },
}
