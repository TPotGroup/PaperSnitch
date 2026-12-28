import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { BridgeContribution } from './index.tsx'

const meta = {
  component: BridgeContribution,
  args: { kind: 'project', copy: fn(async () => {}) },
} satisfies Meta<typeof BridgeContribution>
export default meta
type Story = StoryObj<typeof meta>

export const IndependentProject: Story = {
  play: async ({ canvas, userEvent, args }) => {
    const issue = canvas.getByRole('link', { name: /Open a GitHub issue/ })
    await expect(issue).toHaveAttribute(
      'href',
      expect.stringContaining('/issues/new?'),
    )
    await userEvent.click(canvas.getByText('Show bridge prompt'))
    await userEvent.click(canvas.getByRole('button', { name: 'Copy prompt' }))
    await expect(args.copy).toHaveBeenCalledWith(
      'Read .agents/skills/papersnitch-add-project/SKILL.md and add [project name].',
    )
    await expect(canvas.getByRole('status')).toHaveTextContent('Prompt copied.')
  },
}

export const PaperSource: Story = { args: { kind: 'source' } }

export const ManualCopy: Story = {
  args: {
    kind: 'source',
    copy: fn(() => Promise.reject(new Error('Clipboard unavailable'))),
  },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByText('Show bridge prompt'))
    await userEvent.click(canvas.getByRole('button', { name: 'Copy prompt' }))
    await expect(args.copy).toHaveBeenCalledWith(
      'Read .agents/skills/papersnitch-add-source/SKILL.md and add [source name].',
    )
    await expect(canvas.getByRole('status')).toHaveTextContent(
      'Select and copy the prompt above.',
    )
    await expect(
      canvas.getByText(/papersnitch-add-source\/SKILL\.md/),
    ).toBeVisible()
  },
}
