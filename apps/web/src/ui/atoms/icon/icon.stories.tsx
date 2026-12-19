import type { Meta, StoryObj } from '@storybook/react-vite'
import type { ComponentProps } from 'react'
import { expect } from 'storybook/test'
import css from './icon-preview.module.css'
import { Icon, iconNames, iconSizes } from './index.tsx'

type PreviewProps = ComponentProps<typeof Icon> & {
  stroke?: number
  colour?: string
}
const meta = {
  component: Icon,
  args: { name: 'search', size: 'medium' },
  argTypes: {
    name: { control: 'select', options: iconNames },
    size: { control: 'radio', options: iconSizes },
    stroke: { control: { type: 'range', min: 1, max: 3, step: 0.1 } },
    colour: { control: 'color' },
  },
  decorators: [
    (Story, { args }) => {
      const style = { color: args.colour, '--icon-stroke': args.stroke }
      return (
        <div className={css.preview} style={style}>
          <Story />
        </div>
      )
    },
  ],
} satisfies Meta<PreviewProps>
export default meta
type Story = StoryObj<typeof meta>

export const Catalogue: Story = {
  parameters: { controls: { exclude: ['name', 'label'] } },
  render: ({ size = 'medium' }) => (
    <div className={css.gallery}>
      {iconNames.map((name) => (
        <figure key={name}>
          <Icon name={name} size={size} />
          <figcaption>{name}</figcaption>
        </figure>
      ))}
    </div>
  ),
}
export const Playground: Story = {
  render: ({ name, size = 'medium', label }) => (
    <div className={css.sample}>
      <Icon name={name} size={size} {...(label && { label })} />
    </div>
  ),
}
export const Labelled: Story = {
  args: { name: 'warning', label: 'Warning' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('img', { name: 'Warning' })).toBeVisible()
  },
}
