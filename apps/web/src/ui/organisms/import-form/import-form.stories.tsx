import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { ImportForm } from './index.tsx'

const meta = {
  component: ImportForm,
  args: { onSubmit: fn(), pending: false },
  decorators: [
    (Story) => (
      <div style={{ width: 'min(26rem, 85vw)' }}>
        <Story />
      </div>
    ),
  ],
  parameters: { layout: 'centered' },
} satisfies Meta<typeof ImportForm>
export default meta
type Story = StoryObj<typeof meta>
export const Ready: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.type(
      canvas.getByRole('textbox'),
      'https://doi.org/10.1234/recall.1998{Enter}',
    )
    await expect(args.onSubmit).toHaveBeenCalledWith({
      ref: '10.1234/recall.1998',
    })
  },
}
export const Correction: Story = { args: { initialRef: 'PMC1234567' } }
export const FromLibrary: Story = {
  args: { initialRef: '10.1234/recall.1998' },
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByText(/We check the library first/)).toBeVisible()
    await expect(args.onSubmit).not.toHaveBeenCalled()
    await userEvent.click(canvas.getByRole('button', { name: 'Import paper' }))
    await expect(args.onSubmit).toHaveBeenCalledWith({ ref: args.initialRef })
  },
}
export const Invalid: Story = {
  play: async ({ canvas, userEvent, args }) => {
    const field = canvas.getByRole('textbox')
    const submit = canvas.getByRole('button', { name: 'Import paper' })
    const before = submit.getBoundingClientRect()
    await userEvent.type(field, '10.1234{Enter}')
    await expect(canvas.getByRole('alert')).toBeVisible()
    await expect(field).toHaveFocus()
    await expect(args.onSubmit).not.toHaveBeenCalled()
    await expect(submit.getBoundingClientRect().toJSON()).toEqual(
      before.toJSON(),
    )
  },
}
export const Submitting: Story = { args: { pending: true } }
