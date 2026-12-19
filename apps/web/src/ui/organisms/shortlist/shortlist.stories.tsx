import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { Shortlist } from './index.tsx'

const text =
  'J. Lin. Memory and sleep. 2022. PaperSnitch version 97a9621a-1eb6-4615-bf9d-b88b51ce66ba. https://doi.org/10.1234/example'
const item = {
  id: 'one',
  title: 'Memory and sleep',
  citation: { data: text },
  context: 'Search “sleep” in titles and authors · Year 2022',
}

const meta = {
  component: Shortlist,
  args: {
    entries: [item],
    stored: true,
    onRemove: fn(),
    onCopy: fn(() => Promise.resolve()),
    onDownload: fn(),
  },
} satisfies Meta<typeof Shortlist>
export default meta
type Story = StoryObj<typeof meta>

export const Preview: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByText('Review shortlist (1)'))
    await expect(canvas.queryByText(/Search “sleep”/)).toBeNull()
    await userEvent.click(
      canvas.getByRole('button', { name: 'Copy shortlist' }),
    )
    await expect(args.onCopy).toHaveBeenCalledWith(text)
    await userEvent.click(canvas.getByRole('checkbox'))
    await expect(canvas.getByText(/Search “sleep”/)).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Download text' }))
    await expect(args.onDownload).toHaveBeenCalledWith(
      text + '\n' + item.context,
    )
    await userEvent.click(canvas.getByRole('button', { name: /Remove Memory/ }))
    await expect(args.onRemove).toHaveBeenCalledWith(item.id)
  },
}
export const Incomplete: Story = {
  args: {
    stored: false,
    entries: [
      item,
      { ...item, id: 'two', title: 'Recall', citation: { retry: fn() } },
    ],
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByText('Review shortlist (2)'))
    await expect(
      canvas.getByRole('button', { name: 'Copy shortlist' }),
    ).toBeDisabled()
    await expect(
      canvas.getByRole('button', { name: 'Try again' }),
    ).toBeVisible()
  },
}

export const ComparePassages: Story = {
  args: {
    expanded: true,
    entries: [4, 7].map((page) => ({
      ...item,
      id: String(page),
      page,
      href: '/papers/one?page=' + String(page) + '#reader',
      citation: {
        data:
          (page === 4 ? '“Protocol.” ' : '“Outcome.” ') +
          text +
          ' PDF page ' +
          String(page) +
          '.',
      },
    })),
  },
  play: async ({ canvas, userEvent, args }) => {
    await expect(
      canvas.getByRole('link', { name: 'Open passage · page 4' }),
    ).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Download text' }))
    await expect(args.onDownload).toHaveBeenCalledWith(
      expect.stringMatching(/Protocol[\s\S]+Outcome/),
    )
  },
}
