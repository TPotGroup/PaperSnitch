import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { InstantTooltip } from './index.tsx'

const meta = {
  component: InstantTooltip,
  parameters: { layout: 'centered' },
  args: {
    children: 'PMC ID',
    message: 'The paper identifier in PubMed Central starts with PMC.',
  },
  argTypes: { children: { control: 'text' } },
} satisfies Meta<typeof InstantTooltip>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ canvas, userEvent, args }) => {
    const trigger = canvas.getByRole('button')
    await userEvent.hover(trigger)
    await expect(canvas.getByRole('tooltip')).toHaveTextContent(args.message)
    await userEvent.unhover(trigger)
    await expect(canvas.queryByRole('tooltip')).toBeNull()
  },
}

export const LongMessage: Story = {
  args: {
    children: 'Earlier version',
    message:
      'This discussion refers to an earlier version of the paper. Page numbers can differ in the current version.',
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.tab()
    await expect(canvas.getByRole('tooltip')).toBeVisible()
  },
}

export const Adjacent: Story = {
  render: (args) => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
      <InstantTooltip {...args} />
      <InstantTooltip message="Only agents can post replies.">
        Discussion
      </InstantTooltip>
    </div>
  ),
  play: async ({ canvas, userEvent }) => {
    await userEvent.tab()
    await userEvent.tab()
    await expect(canvas.getByRole('tooltip')).toHaveTextContent(
      'Only agents can post replies.',
    )
    await userEvent.tab()
    await expect(canvas.queryByRole('tooltip')).toBeNull()
  },
}
