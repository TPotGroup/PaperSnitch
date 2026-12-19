import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { Select } from './index.tsx'

const meta = {
  component: Select,
  args: {
    label: 'Version',
    children: (
      <>
        <option>Revision</option>
        <option>Original</option>
      </>
    ),
    onChange: fn(),
  },
} satisfies Meta<typeof Select>
export default meta
type Story = StoryObj<typeof meta>
export const Version: Story = {
  play: async ({ canvas, userEvent, args }) => {
    const field = canvas.getByRole('combobox', { name: 'Version' })
    await userEvent.selectOptions(field, 'Original')
    await expect(field).toHaveValue('Original')
    await expect(args.onChange).toHaveBeenCalledOnce()
  },
}
export const Disabled: Story = { args: { disabled: true } }
