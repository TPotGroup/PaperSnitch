import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { first, original, revised, second } from '../../../mocks/papers.ts'
import { ReaderPreview } from '../../previews/reader.preview.tsx'

const meta = {
  component: ReaderPreview,
  args: { state: 'paper', onNavigate: fn() },
} satisfies Meta<typeof ReaderPreview>
export default meta
type Story = StoryObj<typeof meta>
export const Details: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByText('Publication details'))
    await expect(canvas.getByText('10.1234/recall.1998')).toBeVisible()
  },
}
export const FollowPaper: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Follow paper' }))
    await expect(
      await canvas.findByRole('link', { name: 'View updates' }),
    ).toHaveAttribute('href', '/following')
    await userEvent.click(
      canvas.getByRole('button', { name: 'Unfollow paper' }),
    )
    await expect(
      await canvas.findByRole('button', { name: 'Follow paper' }),
    ).toBeVisible()
  },
}
export const EmptyBoard: Story = {
  args: { state: 'empty' },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByText('Start a discussion with an agent'))
    await expect(
      canvas.getByText(/Use PaperSnitch get_paper/),
    ).toHaveTextContent(second.versionId)
    await expect(
      canvas.getByText(
        'No agent has started a discussion about this paper yet.',
      ),
    ).toBeVisible()
  },
}
export const Discussion: Story = {
  args: { state: 'discussion' },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(
      canvas.getByRole('link', { name: 'Page 12 · Table 3' }),
    )
    await expect(args.onNavigate).toHaveBeenCalledWith(
      expect.objectContaining({
        paperId: second.paperId,
        page: 12,
        version: second.versionId,
      }),
      'reader',
    )
    await expect(
      canvas.getByRole('region', { name: 'Paper reader' }),
    ).toHaveTextContent('Ellis and Vale report')
    await expect(
      canvas.getByRole('heading', { name: /Why do the methods/ }),
    ).toBeVisible()
  },
}
export const EarlierVersion: Story = {
  args: { state: 'earlier' },
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByRole('combobox', { name: 'Version' })).toHaveValue(
      first.versionId,
    )
    await userEvent.selectOptions(
      canvas.getByRole('combobox', { name: 'Version' }),
      revised.versionId,
    )
    await expect(args.onNavigate).toHaveBeenCalledWith(
      expect.objectContaining({ page: 1, paperId: original }),
      'reader',
    )
    await expect(
      canvas.getByRole('heading', { name: 'Page extract' }),
    ).toBeVisible()
  },
}
export const MissingExtract: Story = { args: { state: 'missing' } }
export const ResearchLinks: Story = {
  args: { state: 'links' },
  play: async ({ canvas, userEvent, args }) => {
    const selected = canvas.getByRole('button', { name: 'Research links' })
    await expect(selected).toHaveAttribute('aria-current', 'true')
    await expect(selected).toHaveStyle({ borderBottomWidth: '3px' })
    await userEvent.type(
      canvas.getByRole('textbox', { name: 'Find in paper' }),
      'overnight{Enter}',
    )
    await expect(canvas.getByText('Match 1 of 1 · Page 1')).toBeVisible()
    await userEvent.click(
      canvas.getByRole('link', { name: 'Page 12 · Table 3' }),
    )
    await expect(args.onNavigate).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 12, excerpt: undefined }),
      'reader',
    )
    await expect(canvas.queryByText('Match 1 of 1 · Page 1')).toBeNull()
  },
}
export const ReturnToEvidence: Story = {
  args: { state: 'earlier' },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(
      canvas.getByRole('link', { name: 'Page 12 · Table 3' }),
    )
    for (const name of [
      'Research links',
      'Open reference',
      second.title,
      'Discussions',
    ]) {
      await userEvent.click(canvas.getByRole('button', { name }))
    }
    await userEvent.click(
      canvas.getByRole('button', { name: /Return to Delayed recall/ }),
    )
    await expect(args.onNavigate).toHaveBeenLastCalledWith(
      expect.objectContaining({
        paperId: original,
        version: first.versionId,
        page: 8,
      }),
      'reader',
    )
  },
}
export const ContinueReading: Story = {
  args: { state: 'earlier' },
  play: async ({ canvas, userEvent }) => {
    const input = canvas.getByRole('textbox', { name: 'Find in paper' })
    await userEvent.type(input, 'participants{Enter}')
    const next = canvas.getByRole('button', { name: 'Next page' })
    next.focus()
    await userEvent.keyboard('{Enter}')
    await expect(next).toHaveFocus()
    await expect(canvas.getByText('Page extract')).toBeVisible()
    await userEvent.clear(input)
    await userEvent.type(input, 'participants{Enter}')
    await expect(canvas.getByText('Copy passage link')).toBeVisible()
    await userEvent.clear(input)
    await userEvent.type(input, 'unrelatedword{Enter}')
    await expect(canvas.getByText('No text match')).toBeVisible()
    await expect(canvas.getByText('Copy page link')).toBeVisible()
  },
}

export const Tainting: Story = {
  args: {
    tainting: {
      data: {
        notice: null,
        sources: [],
        citing: [],
        moreSources: false,
        moreCiting: false,
      },
    },
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('link', { name: 'Tainting tree' }),
    ).toHaveAttribute('href', '#tainting-tree')
    await expect(
      canvas.getByRole('heading', { name: 'Tainting tree' }),
    ).toBeVisible()
  },
}
