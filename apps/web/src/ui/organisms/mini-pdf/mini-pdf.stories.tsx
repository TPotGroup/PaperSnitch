import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { expect, fn } from 'storybook/test'
import { first, revised } from '../../../mocks/papers.ts'
import { previewUrl } from '../../../mocks/pdf.ts'
import { MiniPdf } from './index.tsx'

const meta = {
  component: MiniPdf,
  args: { paper: first, page: 1, onPage: fn() },
  argTypes: { page: { control: false }, previewUrl: { control: false } },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: '24rem', margin: 'auto' }}>
        <Story />
      </div>
    ),
  ],
  render: function Render(args) {
    const [current, setPage] = useState(args.page)
    return (
      <MiniPdf
        {...args}
        page={current}
        onPage={(page) => {
          args.onPage(page)
          setPage(page)
        }}
      />
    )
  },
} satisfies Meta<typeof MiniPdf>
export default meta
type Story = StoryObj<typeof meta>
export const Preview: Story = {
  args: { previewUrl },
  play: async ({ canvas, userEvent, args }) => {
    await expect(
      canvas.getByRole('button', { name: 'Previous page' }),
    ).toBeDisabled()
    await expect(
      await canvas.findByRole(
        'img',
        { name: /We measured/ },
        { timeout: 10000 },
      ),
    ).toBeVisible()
    await userEvent.selectOptions(canvas.getByRole('combobox'), '8')
    await expect(args.onPage).toHaveBeenCalledWith(8)
    await expect(
      await canvas.findByRole('img', { name: /Table 2/ }, { timeout: 10000 }),
    ).toBeVisible()
    await expect(
      canvas.getByRole('button', { name: 'Next page' }),
    ).toBeDisabled()
  },
}
export const Extract: Story = { args: { paper: revised, page: 9 } }
export const MissingExtract: Story = {
  args: { paper: revised, page: 3 },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('button', { name: 'Copy page link' }),
    ).toBeVisible()
    await expect(
      canvas.getByRole('button', { name: 'Copy citation' }),
    ).toBeVisible()
  },
}
export const Unavailable: Story = {
  args: { previewUrl: 'data:application/pdf;base64,AA==' },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole('alert', {}, { timeout: 10000 }),
    ).toBeVisible()
  },
}

export const ZoomAndRead: Story = {
  args: { previewUrl, page: 5 },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Zoom in' }))
    await expect(canvas.getByText('125%')).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Show text' }))
    await expect(canvas.getByText(/Figure 1\. Participant flow/)).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Zoom out' }))
    await expect(
      canvas.getByRole('button', { name: 'Zoom out' }),
    ).toBeDisabled()
  },
}
export const Passage: Story = {
  args: { page: 4, excerpt: [10, 33] },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('button', { name: 'Copy passage link' }),
    ).toBeVisible()
    await expect(
      canvas.getByRole('button', { name: 'Copy citation' }),
    ).toBeVisible()
    await expect(canvas.getByText(/DOI may open another version/)).toBeVisible()
  },
}
export const InvalidPassage: Story = {
  args: { page: 4, excerpt: [10, 999] },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText('The selection is outside this page.'),
    ).toBeVisible()
    await expect(
      canvas.getByRole('button', { name: 'Copy page link' }),
    ).toBeVisible()
  },
}

export const KeepPassage: Story = {
  args: {
    previewUrl,
    page: 4,
    excerpt: [10, 33],
    onSave: fn(() => true),
    onSelection: fn(),
  },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Show PDF' }))
    await expect(
      canvas.getByRole('button', { name: 'Copy passage link' }),
    ).toBeVisible()
    await expect(
      canvas.getByRole('link', { name: /Open PDF/ }),
    ).toHaveAttribute('href', previewUrl + '#page=4')
    await userEvent.click(canvas.getByRole('button', { name: 'Save passage' }))
    await expect(args.onSave).toHaveBeenCalledWith(
      first,
      4,
      [10, 33],
      expect.any(String),
    )
    await expect(
      canvas.getByRole('link', { name: 'Review shortlist' }),
    ).toHaveAttribute('href', '/library#shortlist')
    await expect(
      canvas.getByRole('link', { name: 'Ask about this passage' }),
    ).toHaveAttribute('href', '#ask')
    await userEvent.click(canvas.getByRole('button', { name: 'Show text' }))
    await expect(
      canvas.getByRole('button', { name: 'Copy passage link' }),
    ).toBeVisible()
  },
}
