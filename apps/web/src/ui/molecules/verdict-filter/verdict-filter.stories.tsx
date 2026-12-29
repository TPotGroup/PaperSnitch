import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { VerdictFilter } from './index.tsx'

const meta = {
  component: VerdictFilter,
  args: { label: 'Claim check outcome', onChange: fn() },
} satisfies Meta<typeof VerdictFilter>
export default meta
type Story = StoryObj<typeof meta>

export const All: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.selectOptions(canvas.getByRole('combobox'), 'contradicted')
    await expect(args.onChange).toHaveBeenCalledWith('contradicted')
  },
}
export const Filtered: Story = { args: { value: 'none' } }
