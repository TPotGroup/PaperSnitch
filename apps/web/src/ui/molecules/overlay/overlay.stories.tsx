import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { previewUrl } from '../../../mocks/pdf.ts'
import { Overlay } from './index.tsx'

const meta = {
  component: Overlay,
  args: {
    copy: fn(async () => {}),
    layers: [
      { src: '/evidence/dish-1.webp', label: 'First dish' },
      { src: '/evidence/dish-2.webp', label: 'Second dish' },
    ],
  },
} satisfies Meta<typeof Overlay>
export default meta
type Story = StoryObj<typeof meta>
export const Closed: Story = {}
export const Aligned: Story = {
  args: { rotation: 180 },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole('button', { name: 'Overlay images' }),
    )
    const angle = canvas.getByRole('slider', { name: 'Rotation of B' })
    await userEvent.click(canvas.getByRole('checkbox'))
    await expect(canvas.getByRole('checkbox')).toBeChecked()
    await expect(
      canvas.getByRole('img', { name: 'Second dish' }).parentElement,
    ).toHaveStyle({
      transform: 'matrix(1, 0, 0, -1, 0, 0)',
    })
    await userEvent.click(canvas.getByRole('button', { name: 'Show B' }))
    await expect(
      canvas.getByRole('slider', { name: 'Opacity of B' }),
    ).toHaveValue('100')
    await userEvent.click(canvas.getByRole('button', { name: 'Reset overlay' }))
    await expect(angle).toHaveValue('180')
    await expect(canvas.getByRole('checkbox')).not.toBeChecked()
    await expect(
      canvas.getByRole('slider', { name: 'Opacity of B' }),
    ).toHaveValue('50')
  },
}
export const ShareAlignment: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(
      canvas.getByRole('button', { name: 'Overlay images' }),
    )
    await userEvent.click(canvas.getByRole('checkbox'))
    await userEvent.click(
      canvas.getByRole('button', { name: 'Copy alignment link' }),
    )
    await expect(args.copy).toHaveBeenCalledWith(
      expect.stringContaining(
        '#compare:/evidence/dish-1.webp@0,/evidence/dish-2.webp@0:100,50,0,100,0,0,1',
      ),
    )
    await expect(canvas.getByRole('status')).toHaveTextContent(
      'Alignment link copied.',
    )
    await userEvent.click(canvas.getByRole('button', { name: 'Reset overlay' }))
    await expect(canvas.queryByRole('status')).not.toBeInTheDocument()
  },
}
export const ManualCopy: Story = {
  args: { copy: fn(() => Promise.reject(new Error('Clipboard unavailable'))) },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(
      canvas.getByRole('button', { name: 'Overlay images' }),
    )
    await userEvent.click(
      canvas.getByRole('button', { name: 'Copy alignment link' }),
    )
    await expect(args.copy).toHaveBeenCalled()
    await expect(
      canvas.getByRole('link', { name: /manually/ }),
    ).toHaveAttribute('href', expect.stringContaining('#compare:'))
  },
}
export const Pages: Story = {
  args: {
    layers: [
      { src: previewUrl, page: 1, label: 'Page one' },
      { src: previewUrl, page: 2, label: 'Page two' },
    ],
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole('button', { name: 'Overlay images' }),
    )
    await expect(
      await canvas.findByRole('img', { name: 'Page two' }, { timeout: 5000 }),
    ).toBeVisible()
  },
}
export const Missing: Story = {
  args: {
    layers: [
      meta.args.layers[0],
      { src: 'data:image/png;base64,AAAA', label: 'Broken scan' },
    ],
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole('button', { name: 'Overlay images' }),
    )
    await expect(await canvas.findByRole('alert')).toBeVisible()
  },
}
