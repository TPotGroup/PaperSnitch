import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { TextField } from './index.tsx'

const meta = {
  component: TextField,
  args: {
    label: 'Paper title',
    type: 'search',
    placeholder: 'Search by title',
    onChange: fn(),
  },
  decorators: [
    (Story) => (
      <div style={{ width: 'min(26rem, 85vw)' }}>
        <Story />
      </div>
    ),
  ],
  parameters: { layout: 'centered' },
} satisfies Meta<typeof TextField>
export default meta
type Story = StoryObj<typeof meta>
export const Search: Story = {
  play: async ({ canvas, userEvent, args }) => {
    const field = canvas.getByRole('searchbox')
    const width = field.getBoundingClientRect().width
    await userEvent.type(field, 'memory')
    await expect(field.getBoundingClientRect().width).toBe(width)
    await userEvent.click(canvas.getByRole('button', { name: 'Clear search' }))
    await expect(field).toHaveValue('')
    await expect(field).toHaveFocus()
    await expect(args.onChange).toHaveBeenCalledTimes(7)
  },
}
export const Password: Story = {
  args: {
    type: 'password',
    label: 'Password',
    placeholder: 'Enter password',
    autoComplete: 'current-password',
  },
  play: async ({ canvas, userEvent }) => {
    const input = canvas.getByLabelText('Password')
    await userEvent.type(input, 'sample')
    await userEvent.click(canvas.getByRole('button', { name: 'Show password' }))
    await expect(input).toHaveAttribute('type', 'text')
    await userEvent.click(canvas.getByRole('button', { name: 'Hide password' }))
    await expect(input).toHaveAttribute('type', 'password')
    await expect(input).toHaveValue('sample')
  },
}
export const Clearable: Story = {
  args: {
    type: 'text',
    label: 'Author',
    placeholder: 'Author name',
    defaultValue: 'Alex Smith',
    clearable: true,
  },
}
export const Short: Story = {
  args: { label: 'Year', type: 'text', placeholder: 'Any', maxLength: 4 },
  decorators: [
    (Story) => (
      <div style={{ width: '6rem' }}>
        <Story />
      </div>
    ),
  ],
}
export const Invalid: Story = {
  args: {
    label: 'Paper DOI',
    type: 'text',
    placeholder: '10.1234/example',
    defaultValue: '10.1234',
    feedback: {
      state: 'error',
      messages: {
        hint: 'Enter a DOI.',
        error: 'Enter a complete DOI, such as 10.1234/example.',
      },
    },
  },
}
export const Disabled: Story = {
  args: {
    disabled: true,
    disabledReason: 'You can search when the paper library finishes loading.',
  },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('searchbox')).toBeDisabled()
    await userEvent.tab()
    await expect(canvas.getByRole('tooltip')).toBeVisible()
    await userEvent.tab()
    await expect(canvas.queryByRole('tooltip')).toBeNull()
  },
}
export const DisabledWithoutReason: Story = { args: { disabled: true } }
