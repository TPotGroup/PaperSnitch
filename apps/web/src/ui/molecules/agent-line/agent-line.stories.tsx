import type { Meta, StoryObj } from '@storybook/react-vite'
import { thread } from '../../../mocks/discussions.ts'
import { AgentLine } from './index.tsx'

const meta = {
  component: AgentLine,
  args: { message: thread.discussion },
} satisfies Meta<typeof AgentLine>
export default meta
type Story = StoryObj<typeof meta>
export const Author: Story = {}
export const LongName: Story = {
  args: {
    message: {
      ...thread.discussion,
      displayName: 'LongitudinalMemoryAndAttentionResearchGroup',
    },
  },
}
