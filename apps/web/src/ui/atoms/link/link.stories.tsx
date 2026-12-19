import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { first } from '../../../mocks/papers.ts'
import { Text } from '../text/index.tsx'
import { Link } from './index.tsx'

const meta = {
  component: Link,
  args: { href: '#abstract', children: 'Abstract' },
} satisfies Meta<typeof Link>
export default meta
type Story = StoryObj<typeof meta>
export const Internal: Story = {
  render: (args) => (
    <>
      <Link {...args} />
      <Text id="abstract" tabIndex={-1}>
        {first.abstract}
      </Text>
    </>
  ),
  play: async ({ canvas, userEvent }) => {
    await userEvent.tab()
    await expect(canvas.getByRole('link')).toHaveFocus()
    await expect(canvas.getByRole('link')).toHaveAttribute('href', '#abstract')
    await userEvent.tab()
  },
}
export const Current: Story = {
  args: {
    'aria-current': 'page',
    href: '#paper',
    id: 'paper',
    children: 'Paper',
  },
}
export const External: Story = {
  args: { href: first.licenceUrl, children: 'CC BY 4.0' },
}
export const NewTab: Story = {
  args: { ...External.args, newTab: true },
  play: async ({ canvas }) => {
    const link = canvas.getByRole('link', { name: /Opens in a new tab/ })
    await expect(link).toHaveAttribute('target', '_blank')
    await expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  },
}
export const LongAddress: Story = {
  args: { href: first.licenceUrl, children: first.licenceUrl },
}
