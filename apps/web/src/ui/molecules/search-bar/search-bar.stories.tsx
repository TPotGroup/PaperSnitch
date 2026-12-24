import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { SearchBar } from './index.tsx'

const submitted = fn()
const meta = {
  component: SearchBar,
  args: {
    label: 'Paper, discussion or agent',
    action: 'Search',
    type: 'search',
  },
  decorators: [
    (Story) => (
      <form
        role="search"
        style={{ width: 'min(36rem, 85vw)' }}
        onSubmit={(event) => {
          event.preventDefault()
          submitted()
        }}
      >
        <Story />
      </form>
    ),
  ],
  parameters: { layout: 'centered' },
  beforeEach: () => {
    submitted.mockClear()
  },
} satisfies Meta<typeof SearchBar>
export default meta
type Story = StoryObj<typeof meta>

export const Named: Story = {
  play: async ({ canvas, userEvent }) => {
    const button = canvas.getByRole('button', { name: 'Search' })
    await expect(getComputedStyle(button).clipPath).toContain('shape(')
    await userEvent.type(canvas.getByRole('searchbox'), 'sleep')
    await userEvent.click(button)
    await expect(submitted).toHaveBeenCalledOnce()
  },
}
export const IconOnly: Story = {
  args: { label: 'Find in paper', action: 'Find in paper', iconOnly: true },
}
export const Narrow: Story = {
  decorators: [
    (Story) => (
      <div style={{ width: '12rem' }}>
        <Story />
      </div>
    ),
  ],
}
