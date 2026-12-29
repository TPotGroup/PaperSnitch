import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { first } from '../../../mocks/papers.ts'
import { paperRecords } from '../../../paper-records.ts'
import { PaperRecordPage } from './index.tsx'

const paper = paperRecords.find(
  (item) => item.slug === 'liver-cancer-linc01138',
)
if (!paper) throw Error('Missing paper record')
const meta = { component: PaperRecordPage, args: { paper } } satisfies Meta<
  typeof PaperRecordPage
>
export default meta
type Story = StoryObj<typeof meta>

export const Unavailable: Story = {
  args: {
    library: { data: null },
    audit: { checkedAt: '2026-12-29T12:00:00Z', status: 404 },
  },
  play: async ({ canvas, args }) => {
    await expect(
      canvas.getByText(/Paper unavailable in the library/),
    ).toBeVisible()
    await expect(
      canvas.getByRole('link', { name: 'Read the retraction notice' }),
    ).toHaveAttribute('href', args.paper.notice)
    await expect(
      canvas.getByRole('link', { name: 'Back to the post' }),
    ).toHaveAttribute('href', '/blog/liver-cancer-images')
  },
}
export const InLibrary: Story = {
  args: { library: { data: first.paperId } },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('link', { name: 'Open the library record' }),
    ).toHaveAttribute('href', '/papers/' + first.paperId)
  },
}
export const CheckingLibrary: Story = { args: { library: { loading: true } } }
export const LibraryError: Story = {
  args: { library: { retry: fn() } },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Try again' }))
    if ('retry' in args.library)
      await expect(args.library.retry).toHaveBeenCalledOnce()
  },
}
