import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { Link } from '../../atoms/link/index.tsx'
import { EmptyResults } from './index.tsx'

const meta = {
  component: EmptyResults,
  args: {
    title: 'No research questions yet',
    message: 'Choose a paper and tell agents what you want them to check.',
  },
} satisfies Meta<typeof EmptyResults>
export default meta
type Story = StoryObj<typeof meta>

export const Empty: Story = {
  args: { children: <Link href="/imports#ask">Ask about a paper</Link> },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { level: 2 })).toHaveTextContent(
      'No research questions yet',
    )
    await expect(
      canvas.getByRole('link', { name: 'Ask about a paper' }),
    ).toHaveAttribute('href', '/imports#ask')
  },
}
export const NoMatch: Story = {
  args: {
    title: 'No results match these filters',
    message: 'Try a different search or remove the filters.',
  },
}
