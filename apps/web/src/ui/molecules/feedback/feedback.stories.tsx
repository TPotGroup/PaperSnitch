import type { Meta, StoryObj } from '@storybook/react-vite'
import { Feedback } from './index.tsx'

const meta = {
  component: Feedback,
  args: {
    state: 'hint',
    messages: {
      success: 'The paper is in the library.',
      hint: 'Select a paper to read the full text.',
      loading: 'Retrieving the paper.',
      warning: 'This version has no searchable text.',
      error: 'Could not retrieve the paper. Try again.',
    },
  },
} satisfies Meta<typeof Feedback>
export default meta
type Story = StoryObj<typeof meta>
export const Hint: Story = {}
export const Loading: Story = { args: { state: 'loading' } }
export const Warning: Story = { args: { state: 'warning' } }
export const Failure: Story = { args: { state: 'error' } }
export const Success: Story = { args: { state: 'success' } }
