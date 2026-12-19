import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { links } from '../../../mocks/discussions.ts'
import { analysis, original, papers, review } from '../../../mocks/papers.ts'
import { ResearchLinks } from './index.tsx'

const meta = {
  component: ResearchLinks,
  args: {
    location: { paperId: review, links: 'outgoing' },
    titles: Object.fromEntries(papers.map((p) => [p.paperId, p.title])),
    relationships: {
      coverage: [],
      links: links.filter((l) =>
        l.kind === 'citation'
          ? l.citingId === review
          : l.fromPaperId === review,
      ),
    },
    onNavigate: fn(),
  },
} satisfies Meta<typeof ResearchLinks>
export default meta
type Story = StoryObj<typeof meta>
export const References: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(
      canvas.getByRole('button', { name: 'Open reference' }),
    )
    await expect(args.onNavigate).toHaveBeenCalledWith(
      expect.objectContaining({ paperId: original }),
      'reader',
    )
    await expect(canvas.getByText('Unresolved reference')).toBeVisible()
  },
}
export const Incoming: Story = {
  args: {
    location: { paperId: review, links: 'incoming' },
    relationships: {
      coverage: [],
      links: links.filter(
        (l) => l.kind === 'citation' && l.citingId === analysis,
      ),
    },
  },
}
export const Cycle: Story = {
  args: {
    location: {
      paperId: review,
      links: 'outgoing',
      trail: [{ paperId: original }],
    },
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.queryByRole('button', { name: 'Open reference' }),
    ).toBeNull()
    await expect(canvas.getByText('Already in path at step 1')).toBeVisible()
  },
}
export const NoCoverage: Story = {
  args: { relationships: { links: [], coverage: [] } },
}
