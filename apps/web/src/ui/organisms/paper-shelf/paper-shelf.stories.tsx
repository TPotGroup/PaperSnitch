import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { first, tags } from '../../../mocks/papers.ts'
import { PaperShelf } from './index.tsx'

const meta = {
  component: PaperShelf,
  decorators: [
    (Story) => (
      <main style={{ padding: 'var(--space-4)' }}>
        <div style={{ maxWidth: '36rem', margin: 'auto' }}>
          <Story />
        </div>
      </main>
    ),
  ],
  parameters: { layout: 'fullscreen' },
  args: {
    paper: first,
    tags: tags.filter((t) => t.group === 'topic'),
    onPage: fn(),
    onClearMatch: fn(),
    onDiscussion: fn(),
    onLinks: fn(),
  },
} satisfies Meta<typeof PaperShelf>
export default meta
type Story = StoryObj<typeof meta>
export const Shelf: Story = {
  play: async ({ canvas }) => {
    const discussion = canvas.getByRole('button', { name: 'Discussion' })
    const links = canvas.getByRole('button', { name: 'Research links' })
    await expect(discussion).toHaveAttribute('aria-pressed', 'true')
    await expect(links).toHaveAttribute('aria-pressed', 'false')
    await expect(discussion).toHaveStyle({ borderBottomWidth: '3px' })
    await expect(links).toHaveStyle({ borderBottomWidth: '3px' })
  },
}
export const RepeatedOnOnePage: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.type(canvas.getByRole('textbox'), 'THE{Enter}')
    await expect(args.onPage).toHaveBeenLastCalledWith(1, [88, 91])
    await userEvent.click(canvas.getByRole('button', { name: 'Next match' }))
    await expect(args.onPage).toHaveBeenLastCalledWith(1, [128, 131])
    await expect(canvas.getByRole('status')).toHaveTextContent(
      /Match 2 of \d+ · Page 1/,
    )
    await userEvent.click(
      canvas.getByRole('button', { name: 'Previous match' }),
    )
    await expect(args.onPage).toHaveBeenLastCalledWith(1, [88, 91])
  },
}
export const WholeWords: Story = {
  args: {
    paper: {
      ...first,
      pages: [{ page: 1, text: 'Unweighted counts and weighted percentages.' }],
    },
  },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('checkbox', { name: 'Whole words' }))
    await userEvent.type(canvas.getByRole('textbox'), 'weighted{Enter}')
    await expect(args.onPage).toHaveBeenLastCalledWith(1, [22, 30])
    await expect(canvas.getByRole('status')).toHaveTextContent('Match 1 of 1')
  },
}
export const EmptyTerm: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.type(canvas.getByRole('textbox'), ' {Enter}')
    await expect(canvas.getByRole('status')).toHaveTextContent('Enter a term')
    await expect(args.onPage).not.toHaveBeenCalled()
  },
}
export const FindPages: Story = {
  play: async ({ canvas, userEvent, args }) => {
    const field = canvas.getByRole('textbox')
    await userEvent.type(field, 'morning{Enter}')
    await expect(args.onPage).toHaveBeenCalledWith(1, [137, 144])
    await userEvent.click(canvas.getByRole('button', { name: 'Find in paper' }))
    await expect(args.onPage).toHaveBeenLastCalledWith(5, [75, 82])
    await expect(canvas.getByRole('status')).toHaveTextContent('Page 5')
    await userEvent.click(canvas.getByRole('button', { name: 'Discussion' }))
    await expect(args.onDiscussion).toHaveBeenCalled()
    await userEvent.click(
      canvas.getByRole('button', { name: 'Research links' }),
    )
    await expect(args.onLinks).toHaveBeenCalled()
  },
}
export const NoMatch: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.type(canvas.getByRole('textbox'), 'insomnia{Enter}')
    await expect(canvas.getByRole('status')).toHaveTextContent('No text match')
    await expect(args.onPage).not.toHaveBeenCalled()
  },
}
export const ResearchLinks: Story = { args: { linksActive: true } }
