import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { imports, receipts } from '../../../mocks/imports.ts'
import { Imports } from './index.tsx'

const meta = {
  component: Imports,
  args: {
    queue: { data: { imports } },
    receipt: undefined,
    filters: {},
    onChange: fn(),
    onSubmit: fn(),
    submission: 'idle',
  },
} satisfies Meta<typeof Imports>
export default meta
type Story = StoryObj<typeof meta>
export const PublicQueue: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.type(canvas.getByRole('textbox'), 'PMC1234567{Enter}')
    await expect(args.onSubmit).toHaveBeenCalledWith({ ref: 'PMC1234567' })
  },
}
export const Empty: Story = { args: { queue: { data: { imports: [] } } } }
export const Loading: Story = { args: { queue: { loading: true } } }
export const Failed: Story = {
  args: { submission: 'failed', queue: { retry: fn() } },
}
function show(state: (typeof imports)[number]['state']) {
  const record = receipts.find((row) => row.state === state)
  if (!record) throw Error('Missing receipt')
  return {
    args: {
      receipt: { data: record },
      filters: { job: record.jobId },
    },
  }
}
export const Queued: Story = show('queued')
export const Retrying: Story = show('retry')
export const Published: Story = show('published')
export const Existing: Story = show('existing')
export const Held: Story = show('held')
export const Rejected: Story = show('rejected')
