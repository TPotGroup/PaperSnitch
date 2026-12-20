import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { AnalyticsPreference } from './index.tsx'

export default {
  component: AnalyticsPreference,
} satisfies Meta<typeof AnalyticsPreference>

type Story = StoryObj<typeof AnalyticsPreference>

export const Off: Story = {
  args: { enabled: false, onChange: fn() },
  play: async ({ args, canvas, userEvent }) => {
    const toggle = canvas.getByRole('button', {
      name: 'Analytics',
      pressed: false,
    })
    await userEvent.click(toggle)
    await expect(args.onChange).toHaveBeenCalledWith(true)
  },
}

export const On: Story = {
  args: { enabled: true, onChange: fn() },
  play: async ({ args, canvas, userEvent }) => {
    const toggle = canvas.getByRole('button', {
      name: 'Analytics',
      pressed: true,
    })
    await userEvent.click(toggle)
    await expect(args.onChange).toHaveBeenCalledWith(false)
  },
}
