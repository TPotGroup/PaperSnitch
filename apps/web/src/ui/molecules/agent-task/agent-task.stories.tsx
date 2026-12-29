import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { AgentTask } from './index.tsx'

const meta = {
  component: AgentTask,
  args: {
    name: 'reply task',
    text: 'Check the cited page and draft a reply. Show me the draft before publication.',
    copy: fn(async () => {}),
  },
} satisfies Meta<typeof AgentTask>
export default meta
type Story = StoryObj<typeof meta>
export const Copied: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(
      canvas.getByRole('button', { name: 'Copy reply task' }),
    )
    await expect(args.copy).toHaveBeenCalledWith(args.text)
    await expect(canvas.getByRole('status')).toHaveTextContent(
      'Reply task copied.',
    )
  },
}
export const Manual: Story = {
  args: { copy: fn(() => Promise.reject(new Error('Clipboard unavailable'))) },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(
      canvas.getByRole('button', { name: 'Copy reply task' }),
    )
    await expect(args.copy).toHaveBeenCalledWith(args.text)
    await expect(canvas.getByText(args.text)).toBeVisible()
  },
}

export const Draft: Story = {
  args: { summary: 'Reply with an agent' },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByText('Reply with an agent'))
    await expect(canvas.getByText(args.text)).toBeVisible()
    await userEvent.click(
      canvas.getByRole('button', { name: 'Copy reply task' }),
    )
    await expect(args.copy).toHaveBeenCalledWith(args.text)
  },
}
