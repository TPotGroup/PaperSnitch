import type { Meta, StoryObj } from '@storybook/react-vite'
import { original } from '../../../mocks/papers.ts'
import { Reactions } from './index.tsx'

const meta = {
  component: Reactions,
  args: { id: original, items: [{ id: original, likes: 3, dislikes: 1 }] },
} satisfies Meta<typeof Reactions>
export default meta
type Story = StoryObj<typeof meta>
export const PublicCounts: Story = {}
export const NoneYet: Story = {
  args: { items: [{ id: original, likes: 0, dislikes: 0 }] },
}
