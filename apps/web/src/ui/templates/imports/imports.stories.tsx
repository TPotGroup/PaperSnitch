import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { receipts } from '../../../mocks/imports.ts'
import { first, second } from '../../../mocks/papers.ts'
import { Imports } from './index.tsx'

const meta = {
  component: Imports,
  args: {
    onSubmit: fn(),
    submission: 'idle',
  },
} satisfies Meta<typeof Imports>
export default meta
type Story = StoryObj<typeof meta>

export const Ready: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.type(canvas.getByRole('textbox'), 'PMC1234567{Enter}')
    await expect(args.onSubmit).toHaveBeenCalledWith({ ref: 'PMC1234567' })
  },
}
export const Returning: Story = { args: { lastJob: receipts[0]?.jobId } }
export const Submitting: Story = { args: { submission: 'pending' } }
export const Failed: Story = { args: { submission: 'failed' } }
export const Loading: Story = { args: { receipt: { loading: true } } }
export const StatusUnavailable: Story = {
  args: { receipt: { retry: fn() } },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Try again' }))
    if (args.receipt && 'retry' in args.receipt)
      await expect(args.receipt.retry).toHaveBeenCalledOnce()
  },
}
function record(state: (typeof receipts)[number]['state']) {
  const data = receipts.find((row) => row.state === state)
  if (!data) throw Error('Missing receipt')
  return { data }
}
export const Queued: Story = { args: { receipt: record('queued') } }
export const Retrying: Story = { args: { receipt: record('retry') } }
export const Published: Story = {
  args: { receipt: record('published'), paper: { data: first } },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('heading', { name: first.title }),
    ).toBeVisible()
    await expect(
      canvas.getByRole('link', { name: 'Open paper' }),
    ).toHaveAttribute('href', '/papers/' + first.paperId)
  },
}
export const Existing: Story = {
  args: { receipt: record('existing'), paper: { data: second } },
}
export const LoadingPaper: Story = {
  args: { receipt: record('published'), paper: { loading: true } },
}
export const MissingDetails: Story = {
  args: { receipt: record('published'), paper: { retry: fn() } },
}
export const Held: Story = { args: { receipt: record('held') } }
export const Rejected: Story = {
  args: { receipt: record('rejected') },
  play: async ({ canvas, userEvent, args }) => {
    const field = canvas.getByRole('textbox')
    await expect(field).toHaveValue('10.1234/unavailable')
    await userEvent.clear(field)
    await userEvent.type(field, 'PMC1234567{Enter}')
    await expect(args.onSubmit).toHaveBeenCalledWith({ ref: 'PMC1234567' })
  },
}
