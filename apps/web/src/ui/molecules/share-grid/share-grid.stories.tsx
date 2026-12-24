import type { Meta, StoryObj } from '@storybook/react-vite'
import { articles } from '../../../articles.ts'
import { ShareGrid } from './index.tsx'

const shares = articles.flatMap((article) => article.share ?? [])
const [groups, studies] = shares
if (!groups || !studies) throw Error('Missing shares')

const meta = {
  component: ShareGrid,
  args: studies,
} satisfies Meta<typeof ShareGrid>
export default meta
type Story = StoryObj<typeof meta>
export const Studies: Story = {}
export const Groups: Story = { args: groups }
export const Night: Story = { globals: { theme: 'FolioDark' } }
