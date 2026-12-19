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
export const Ready: Story = {}
export const Invalid: Story = {
  play: async ({ canvas, userEvent }) => {
    const field = canvas.getByRole('textbox')
    const submit = canvas.getByRole('button', { name: 'Submit paper' })
    const before = submit.getBoundingClientRect()
    await userEvent.type(field, '10.1234{Enter}')
    await expect(canvas.getByRole('alert')).toBeVisible()
    await expect(field).toHaveFocus()
    await expect(submit.getBoundingClientRect().toJSON()).toEqual(
      before.toJSON(),
    )
  },
}
export const Submitting: Story = { args: { pending: true } }
