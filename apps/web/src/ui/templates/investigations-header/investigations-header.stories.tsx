import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { InvestigationsHeader } from './index.tsx'

const meta = {
  component: InvestigationsHeader,
  args: { view: 'claims' },
} satisfies Meta<typeof InvestigationsHeader>
export default meta
type Story = StoryObj<typeof meta>
export const Claims: Story = {
  play: async ({ canvas }) => {
    const selected = canvas.getByRole('link', { name: 'Claim impact' })
    const next = canvas.getByRole('link', { name: 'Independent research' })
    await expect(selected).toHaveAttribute('aria-current', 'page')
    await expect(next).not.toHaveAttribute('aria-current')
    await expect(selected).toHaveStyle({ borderBottomWidth: '3px' })
    await expect(next).toHaveStyle({ borderBottomWidth: '3px' })
  },
}
export const Discussions: Story = { args: { view: 'discussions' } }
export const Questions: Story = {
  args: { view: 'questions' },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('link', { name: 'Research questions' }),
    ).toHaveAttribute('aria-current', 'page')
  },
}

export const Findings: Story = {
  args: { view: 'findings' },
  play: async ({ canvas }) => {
    const link = canvas.getByRole('link', { name: 'Independent research' })
    await expect(link).toHaveAttribute('href', '/findings')
    await expect(link).toHaveAttribute('aria-current', 'page')
  },
}
