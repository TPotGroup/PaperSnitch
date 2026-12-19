import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { links } from '../../../mocks/discussions.ts'
import {
  analysis,
  first,
  original,
  papers,
  review,
  second,
  third,
} from '../../../mocks/papers.ts'
import { ResearchLinks } from './index.tsx'

const incoming = links.find(
  (entry) => entry.kind === 'citation' && entry.citingId === analysis,
)
if (!incoming || incoming.kind !== 'citation')
  throw Error('Expected a citing paper')
const pmc = {
  ...incoming,
  source: 'PMC',
  recordId: 'PMC34567',
  id: 'a9bb5a01-71db-4318-9ff0-584d4326fcec',
}

const meta = {
  component: ResearchLinks,
  args: {
    location: { paperId: review, links: 'outgoing' },
    titles: Object.fromEntries(papers.map((p) => [p.paperId, p.title])),
    relationships: {
      coverage: [],
      groups: {
        first: 1,
        page: 1,
        totalPapers: 1,
        papers: [{ ...first, year: 1998 }],
      },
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
    await userEvent.click(
      canvas.getByRole('button', { name: 'In this library' }),
    )
    await expect(args.onNavigate).toHaveBeenLastCalledWith(
      expect.objectContaining({
        links: 'outgoing',
        library: true,
        cursor: undefined,
      }),
      'research',
    )
  },
}
export const Incoming: Story = {
  args: {
    location: { paperId: review, links: 'incoming' },
    relationships: {
      coverage: [],
      groups: {
        first: 1,
        page: 1,
        totalPapers: 1,
        papers: [{ ...third, year: 2019 }],
      },
      links: [incoming, pmc],
    },
  },
  play: async ({ canvas, userEvent, args }) => {
    await expect(
      canvas.getAllByRole('button', { name: 'Open citing paper' }),
    ).toHaveLength(1)
    await userEvent.click(canvas.getByText(/2 source records/))
    await expect(canvas.getByText(/PMC34567/)).toBeVisible()
    await expect(canvas.getByText(/10.1234\/retention.2019/)).toBeVisible()
    await userEvent.click(
      canvas.getByRole('button', { name: 'Open citing paper' }),
    )
    await expect(args.onNavigate).toHaveBeenCalledWith(
      expect.objectContaining({ paperId: analysis, version: third.versionId }),
      'reader',
    )
  },
}
export const ReturnToRow: Story = {
  args: {
    location: {
      paperId: original,
      links: 'incoming',
      trail: [
        {
          paperId: review,
          links: 'outgoing',
          cursor: analysis,
          row: { id: pmc.id, top: 120 },
          version: second.versionId,
          page: 12,
        },
      ],
    },
    relationships: { coverage: [], links: [] },
  },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: second.title }))
    await expect(args.onNavigate).toHaveBeenCalledWith(
      expect.objectContaining({
        paperId: review,
        links: 'outgoing',
        cursor: analysis,
        page: 12,
        row: { id: pmc.id, top: 120 },
      }),
      'reference-' + pmc.id,
    )
  },
}
export const SelfReference: Story = {
  args: {
    relationships: {
      coverage: [],
      links: [
        { ...incoming, citingId: review, citingVersion: second.versionId },
      ],
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/points to this paper/)).toBeVisible()
    await expect(
      canvas.queryByRole('button', { name: 'Open reference' }),
    ).toBeNull()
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
