import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { RequestQuestion } from './index.tsx'

const meta = {
  component: RequestQuestion,
  args: { value: '', onChange: fn(), pending: false },
} satisfies Meta<typeof RequestQuestion>
export default meta
type Story = StoryObj<typeof meta>
export const Empty: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.type(canvas.getByRole('textbox'), 'A')
    await expect(args.onChange).toHaveBeenCalledWith('A')
  },
}
export const Preview: Story = {
  name: 'Selected quotation',
  args: {
    value: 'Why did six participants leave?',
    quotation: '94 participants completed the trial.',
  },
}
export const Submitting: Story = { args: { ...Preview.args, pending: true } }
