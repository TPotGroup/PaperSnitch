import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { tags } from '../../../mocks/papers.ts'
import { paperPreview } from '../../previews/paper.preview.tsx'
import { TagChip } from './index.tsx'

const memory = tags.find((tag) => tag.id === 'memory')
if (!memory) throw Error('Missing memory tag')

const meta = {
  component: TagChip,
  decorators: [paperPreview],
  args: { tag: memory },
} satisfies Meta<typeof TagChip>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Filter: Story = {
  args: { pressed: false, onClick: fn() },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(
      canvas.getByRole('button', { name: 'Memory', pressed: false }),
    )
    await expect(args.onClick).toHaveBeenCalledOnce()
  },
}
export const Selected: Story = { args: { pressed: true, onClick: fn() } }
