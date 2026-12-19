import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { first, second } from '../../../mocks/papers.ts'
import { Home } from './index.tsx'

const meta = {
  component: Home,
  parameters: { layout: 'fullscreen' },
  args: { quiz: first, followUp: second },
} satisfies Meta<typeof Home>
export default meta
type Story = StoryObj<typeof meta>
export const Welcome: Story = {}
export const WithoutLocalCopies: Story = {
  args: { quiz: undefined, followUp: undefined },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('link', { name: /Read the original study/ }),
    ).toHaveAttribute('href', 'https://doi.org/10.1186/s41235-023-00488-9')
  },
}
export const TestAssumption: Story = {
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('Yes')
    await userEvent.click(canvas.getByRole('button', { name: '+1°' }))
    await expect(canvas.getByRole('status')).toHaveTextContent('No')
    await expect(canvas.getByText('7°', { exact: true })).toBeVisible()
    await userEvent.click(canvas.getByText('Check the counterexample'))
    await expect(
      canvas.getByText(/The ridge correction was never applied/),
    ).toBeVisible()
    await expect(
      canvas.getByRole('link', { name: /Coastal study.*PDF/ }),
    ).toHaveAttribute('href', '/examples/calibration-803.pdf')
  },
}
export const Night: Story = { globals: { theme: 'FolioDark' } }

export const PublishedCase: Story = {
  args: { claimId: second.paperId },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('link', { name: 'Explore the investigation' }),
    ).toHaveAttribute('href', '/claims/' + second.paperId)
    await expect(canvas.getByText('3.81 points')).toBeVisible()
  },
}
