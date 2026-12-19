import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { receipts } from '../../../mocks/imports.ts'
import { first, second } from '../../../mocks/papers.ts'
import { Imports } from './index.tsx'

const origin = 'https://research.example.org'
const meta = {
  component: Imports,
  args: {
    onSubmit: fn(),
    submission: 'idle',
    origin,
    copy: fn(() => Promise.resolve()),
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
const initialRef = '10.1234/recall.1998'
const known = {
  initialRef,
  lookup: { data: { papers: [{ ...first, year: 1998 }] } },
}
export const CheckingLibrary: Story = {
  args: { initialRef, lookup: { loading: true } },
}
export const CheckUnavailable: Story = {
  args: { initialRef, lookup: { retry: fn() } },
}
export const LookupFailed: Story = {
  args: { initialRef, submission: 'lookup-failed' },
}
export const NewReference: Story = {
  args: { initialRef: 'PMC12345', lookup: { data: { papers: [] } } },
}
export const KnownReference: Story = {
  args: known,
  play: async ({ canvas, userEvent, args }) => {
    await expect(
      canvas.getByRole('link', { name: 'Open paper' }),
    ).toHaveAttribute('href', '/papers/' + first.paperId)
    await expect(args.onSubmit).not.toHaveBeenCalled()
    await userEvent.click(
      canvas.getByRole('button', { name: 'Check for a new version' }),
    )
    await expect(args.onSubmit).toHaveBeenCalledWith(
      { ref: initialRef },
      'revision',
    )
  },
}
export const CheckingVersion: Story = {
  args: { ...known, submission: 'pending' },
}
export const VersionCheckFailed: Story = {
  args: { ...known, submission: 'failed' },
}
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
export const Queued: Story = {
  args: { receipt: record('queued') },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(
      canvas.getByRole('button', { name: 'Copy status link' }),
    )
    await expect(args.copy).toHaveBeenCalledWith(
      origin + '/imports?job=' + record('queued').data.jobId,
    )
    await expect(await canvas.findByText('Status link copied.')).toBeVisible()
  },
}
export const Retrying: Story = {
  args: { receipt: record('retry') },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/try again automatically/)).toBeVisible()
  },
}
export const ClipboardUnavailable: Story = {
  args: {
    receipt: record('queued'),
    copy: fn(() => Promise.reject(new Error('Clipboard unavailable'))),
  },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(
      canvas.getByRole('button', { name: 'Copy status link' }),
    )
    const url = origin + '/imports?job=' + record('queued').data.jobId
    await expect(args.copy).toHaveBeenCalledWith(url)
    await expect(
      await canvas.findByRole('link', { name: url }),
    ).toHaveAttribute('href', url)
  },
}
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
export const Held: Story = {
  args: { receipt: record('held') },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/will not retry automatically/)).toBeVisible()
    await expect(
      canvas.getByText(/Check the revision history/, {
        selector: '[role="status"]',
      }),
    ).toBeVisible()
  },
}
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

export const RequestCheck: Story = {
  args: { ...known, ask: true },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.type(
      canvas.getByRole('textbox', { name: 'Public question' }),
      'Who left?',
    )
    await userEvent.click(
      canvas.getByRole('button', { name: 'Request a check' }),
    )
    await expect(args.onSubmit).toHaveBeenCalledWith({
      ref: initialRef,
      question: 'Who left?',
    })
  },
}
export const RequestFailed: Story = {
  args: { ask: true, submission: 'question-failed' },
}
export const RecoverImport: Story = {
  args: {
    receipt: record('queued'),
    tracking: { stored: true, following: false, onToggle: fn() },
  },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Follow import' }))
    await expect(args.tracking?.onToggle).toHaveBeenCalledOnce()
  },
}
export const StorageBlocked: Story = {
  args: {
    receipt: record('queued'),
    tracking: { stored: false, following: false, onToggle: fn() },
  },
}
