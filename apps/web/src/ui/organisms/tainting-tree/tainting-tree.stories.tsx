import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { first, second, third } from '../../../mocks/papers.ts'
import { TaintingTree } from './index.tsx'

const meta = {
  component: TaintingTree,
  args: { title: second.title, paperId: second.paperId },
} satisfies Meta<typeof TaintingTree>
export default meta
type Story = StoryObj<typeof meta>

const empty = {
  notice: null,
  sources: [],
  citing: [],
  moreSources: false,
  moreCiting: false,
}
export const Empty: Story = { args: { result: { data: empty } } }
export const Loading: Story = { args: { result: { loading: true } } }
export const Unavailable: Story = {
  args: { result: { retry: fn() } },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Try again' }))
    if ('retry' in args.result)
      await expect(args.result.retry).toHaveBeenCalledOnce()
  },
}
export const Retracted: Story = {
  args: {
    result: { data: { ...empty, notice: 'https://example.org/retraction' } },
  },
}
export const Dependencies: Story = {
  args: {
    result: {
      data: {
        ...empty,
        citing: [
          {
            paperId: second.versionId,
            title: 'Follow-up trial on delayed recall',
            notice: null,
            kind: 'citation',
            note: null,
            investigation: null,
          },
        ],
        sources: [
          {
            paperId: first.paperId,
            title: first.title,
            notice: 'https://example.org/retraction',
            kind: 'tainted',
            note: 'The review used the original estimate in its calculation.',
            investigation: null,
          },
          {
            paperId: third.paperId,
            title: third.title,
            notice: null,
            kind: 'tainted',
            note: 'The review repeated the contradicted estimate.',
            investigation: null,
          },
        ],
      },
    },
  },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getAllByText(/Tainted by/)).toHaveLength(2)
    await expect(
      canvas.getByRole('link', { name: first.title }),
    ).toHaveAttribute('href', '/papers/' + first.paperId + '#tainting-tree')
    await userEvent.click(canvas.getByText('Evidence for ' + first.title))
    await expect(
      canvas.getByText(
        'The review used the original estimate in its calculation.',
      ),
    ).toBeVisible()
    await expect(
      canvas.getByRole('link', { name: 'Read retraction notice' }),
    ).toBeVisible()
  },
}
