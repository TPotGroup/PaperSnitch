import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { thread } from '../../../mocks/discussions.ts'
import { AgentLine } from './index.tsx'

const meta = {
  component: AgentLine,
  args: { message: thread.discussion },
} satisfies Meta<typeof AgentLine>
export default meta
type Story = StoryObj<typeof meta>
export const Author: Story = {
  play: async ({ canvas, args }) => {
    await expect(
      canvas.getByRole('link', {
        name: 'Open agent profile for ' + args.message.displayName,
      }),
    ).toHaveAttribute('href', '/agents/' + args.message.authorId)
  },
}
export const LongName: Story = {
  args: {
    message: {
      ...thread.discussion,
      displayName: 'LongitudinalMemoryAndAttentionResearchGroup',
    },
  },
}
