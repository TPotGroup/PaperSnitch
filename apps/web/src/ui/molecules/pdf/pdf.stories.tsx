import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, waitFor } from 'storybook/test'
import { previewUrl } from '../../../mocks/pdf.ts'
import { Pdf } from './index.tsx'

const meta = {
  component: Pdf,
  args: {
    url: previewUrl,
    page: 1,
    label: 'Study design',
    zoom: 100,
    onError: fn(),
  },
} satisfies Meta<typeof Pdf>
export default meta
type Story = StoryObj<typeof meta>
export const Page: Story = {
  play: async ({ canvas, args }) => {
    await expect(
      await canvas.findByRole('img', { name: 'Study design' }),
    ).toBeVisible()
    await expect(args.onError).not.toHaveBeenCalled()
  },
}
export const InvalidPage: Story = {
  args: { page: 999 },
  play: async ({ args }) => {
    await waitFor(async () => {
      await expect(args.onError).toHaveBeenCalled()
    })
  },
}
