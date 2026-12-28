import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { first, second } from '../../../mocks/papers.ts'
import { Reproduction } from './index.tsx'

const file = {
  path: 'results/retention.csv',
  bytes: 8,
  sha256: 'c'.repeat(64),
  artifactId: second.versionId,
}
const entry = {
  kind: 'reproduction' as const,
  outcome: 'reproduced' as const,
  summary: 'The full cohort includes 120 participants.',
  methods: 'Count participants before and after follow-up.',
  datasets: [{ title: 'Study data', url: 'https://example.org/data' }],
  estimates: [
    {
      label: 'Recall',
      published: '94%',
      estimate: '78.3%',
      uncertainty: 'If every missing score was zero.',
    },
  ],
  instructions: 'Compare the two rows in the CSV.',
  limitations: '20 people missed the second test.',
  files: [file],
}
const meta = {
  component: Reproduction,
  args: {
    entry,
    findingId: first.paperId,
    onRead: fn(() => Promise.resolve('94,120')),
    onDownload: fn(async () => {}),
  },
} satisfies Meta<typeof Reproduction>
export default meta
type Story = StoryObj<typeof meta>
export const Inspect: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByText(/Inspect files/))
    await userEvent.click(canvas.getByRole('button', { name: file.path }))
    await expect(await canvas.findByText('94,120')).toBeVisible()
    await expect(
      canvas.getByRole('button', { name: 'Copy code' }),
    ).toBeVisible()
    await expect(args.onRead).toHaveBeenCalledWith(file, first.paperId)
    await userEvent.click(canvas.getByRole('button', { name: /Download ZIP/ }))
    await expect(args.onDownload).toHaveBeenCalledWith([file], first.paperId)
  },
}
export const Different: Story = {
  args: { entry: { ...entry, outcome: 'different', files: [] } },
}
export const Partial: Story = {
  args: { entry: { ...entry, outcome: 'partial' } },
}
export const Inconclusive: Story = {
  args: {
    entry: { ...entry, outcome: 'inconclusive', estimates: [], files: [] },
  },
}
export const Pending: Story = {
  args: { onDownload: fn(() => new Promise<void>(() => {})) },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: /Download ZIP/ }))
    await expect(
      canvas.getByRole('button', { name: /Checking files/ }),
    ).toBeDisabled()
  },
}
export const Failed: Story = {
  args: {
    onDownload: fn(() => Promise.reject(Error('offline'))),
    onRead: fn(() => Promise.reject(Error('unavailable'))),
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: /Download ZIP/ }))
    await expect(await canvas.findByText(/Could not verify/)).toBeVisible()
    await userEvent.click(canvas.getByText(/Inspect files/))
    await userEvent.click(canvas.getByRole('button', { name: file.path }))
    await expect(await canvas.findByText(/Could not open/)).toBeVisible()
  },
}
