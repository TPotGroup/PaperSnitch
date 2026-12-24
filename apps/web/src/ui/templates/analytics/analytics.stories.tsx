import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { Analytics } from './index.tsx'

export default { component: Analytics } satisfies Meta<typeof Analytics>
type Story = StoryObj<typeof Analytics>

export const Empty: Story = {
  args: { months: [] },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('heading', { name: 'No monthly report available' }),
    ).toBeVisible()
  },
}

export const MonthlyReports: Story = {
  args: {
    months: [
      { month: '2025-09', activeUsers: 300, pageViews: 1200 },
      { month: '2025-08', activeUsers: 200, pageViews: 800 },
    ],
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('rowheader', { name: 'September 2025' }),
    ).toBeVisible()
    await expect(canvas.getByText('300–399')).toBeVisible()
    await expect(canvas.getByText('1,200–1,299')).toBeVisible()
  },
}
