import type { Meta, StoryObj } from '@storybook/react-vite'
import { Wordmark } from './index.tsx'

export default {
  component: Wordmark,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof Wordmark>
export const Eclipse: StoryObj<typeof Wordmark> = {}
export const Reversed: StoryObj<typeof Wordmark> = {
  globals: { theme: 'FolioDark' },
}
