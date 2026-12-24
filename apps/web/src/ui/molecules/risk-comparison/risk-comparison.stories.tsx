import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { articles } from '../../../articles.ts'
import { RiskComparison } from './index.tsx'

const starch = articles.find((article) => article.comparison)?.comparison
if (!starch) throw Error('Missing comparison')

const meta = {
  component: RiskComparison,
  args: starch,
} satisfies Meta<typeof RiskComparison>
export default meta
type Story = StoryObj<typeof meta>
export const Mortality: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('0% to 14%')).toBeVisible()
    await expect(canvas.getByText('2% to 17%')).toBeVisible()
  },
}
export const Night: Story = { globals: { theme: 'FolioDark' } }
