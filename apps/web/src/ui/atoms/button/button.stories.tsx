import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { Icon as Glyph } from '../icon/index.tsx'
import { Button, buttonVariants } from './index.tsx'

export default {
  component: Button,
  args: { children: 'Search library', disabled: false },
  argTypes: {
    variant: { control: 'radio', options: buttonVariants },
  },
} satisfies Meta<typeof Button>

type Story = StoryObj<typeof Button>
export const Primary: Story = { args: { variant: 'primary' } }
export const Secondary: Story = { args: { variant: 'secondary' } }
export const Quiet: Story = { args: { variant: 'quiet' } }
export const Disabled: Story = { args: { disabled: true } }
export const Icon: Story = {
  args: {
    iconOnly: true,
    'aria-label': 'Search library',
    children: <Glyph name="search" />,
    onClick: fn(),
  },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(
      canvas.getByRole('button', { name: 'Search library' }),
    )
    await expect(args.onClick).toHaveBeenCalledOnce()
  },
}
export const DisabledIcon: Story = {
  args: { ...Icon.args, disabled: true },
}
