import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { extract, links } from '../../../mocks/discussions.ts'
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
        selfReferences: 0,
        sourceRecords: 1,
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
    const selected = canvas.getByRole('button', { name: 'References' })
    await expect(selected).toHaveAttribute('aria-pressed', 'true')
    await expect(selected).toHaveStyle({ borderBottomWidth: '3px' })
    await userEvent.click(
      canvas.getByRole('button', { name: 'Open reference' }),
    )
    await expect(args.onNavigate).toHaveBeenCalledWith(
      expect.objectContaining({ paperId: original }),
      'reader',
    )
    await expect(canvas.getByText('No usable DOI recorded')).toBeVisible()
    await userEvent.click(
      canvas.getByRole('button', { name: 'Trace the claim' }),
    )
    await expect(args.onNavigate).toHaveBeenLastCalledWith(
      expect.objectContaining({
        links: 'incoming',
        impact: true,
        cursor: undefined,
      }),
      'research',
    )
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
        selfReferences: 0,
        sourceRecords: 2,
        papers: [{ ...third, year: 2019 }],
      },
      links: [incoming, pmc],
    },
  },
  play: async ({ canvas, userEvent, args }) => {
    await expect(
      canvas.getAllByRole('button', { name: 'Open citing paper' }),
    ).toHaveLength(1)
    await userEvent.click(canvas.getByText(/2 source records ·/))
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
    location: { paperId: review, links: 'incoming' },
    relationships: {
      coverage: [],
      groups: {
        page: 1,
        first: 1,
        totalPapers: 0,
        selfReferences: 1,
        sourceRecords: 0,
        papers: [],
      },
      links: [
        { ...incoming, citingId: review, citingVersion: second.versionId },
      ],
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/points to this paper/)).toBeVisible()
    await expect(
      canvas.queryByRole('button', { name: 'Open citing paper' }),
    ).toBeNull()
    await expect(
      canvas.getByText(/0 other citing papers.*1 self-reference/),
    ).toBeVisible()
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

const example = links.find((link) => link.kind === 'analysis')
if (!example) throw Error('Missing passage pair')
const response = {
  replyId: 'e946a15a-31e5-4276-8efa-19acc169aa44',
  body: 'Check the six exclusions before using this count.',
}
const direct = {
  ...example,
  relation: 'repeats',
  explanation: 'The review gives a different number of completions.',
  from: {
    ...example.from,
    quotation: 'Ellis and Vale report 100 completions.',
  },
  to: {
    ...example.to,
    quotation: 'Of 100 participants, 94 completed the study.',
  },
  sources: {
    from: { ...extract(second, 12), status: 'match' },
    to: { ...extract(first, 8), status: 'match' },
  },
  trace: {
    status: 'candidate',
    depth: 1,
    fromTitle: second.title,
    toTitle: first.title,
    responses: [response],
  },
} satisfies typeof example
const indirect = {
  ...direct,
  id: '09e2a5bc-3109-4d65-98cb-db7a023c6dff',
  relation: 'uses',
  explanation: 'The follow-up uses the count in the review.',
  fromPaperId: analysis,
  toPaperId: review,
  from: {
    versionId: third.versionId,
    firstPage: 4,
    lastPage: 4,
    quotation: 'We used 100 completed tests as the denominator',
  },
  to: direct.from,
  sources: {
    from: { ...extract(third, 4), status: 'match' },
    to: direct.sources.from,
  },
  trace: {
    status: 'candidate',
    depth: 2,
    via: direct.id,
    fromTitle: third.title,
    toTitle: second.title,
    responses: [],
  },
} satisfies typeof example
const background = {
  ...direct,
  id: '58dcdd40-2c8a-40f5-b32a-577faa56bdc3',
  relation: 'context',
  to: { ...direct.to, quotation: 'The mean score was 21 of 30 pairs.' },
  explanation: 'The study reports the mean score separately.',
  trace: { ...direct.trace, status: 'context', responses: [] },
} satisfies typeof example
export const ClaimTrace: Story = {
  args: {
    location: { paperId: original, links: 'incoming', impact: true },
    relationships: {
      coverage: [],
      impact: { claim: direct.id, truncated: false },
      links: [direct, background, indirect],
    },
  },
  play: async ({ canvas, userEvent, args }) => {
    await expect(
      canvas.getAllByRole('link', { name: /Candidate use/ }),
    ).toHaveLength(2)
    await expect(
      canvas.getByRole('link', { name: /Context only/ }),
    ).toBeVisible()
    await userEvent.click(
      canvas.getByRole('button', { name: 'Trace this passage' }),
    )
    await expect(args.onNavigate).toHaveBeenCalledWith(
      expect.objectContaining({ impact: true, claim: background.id }),
      'research',
    )
    await userEvent.click(canvas.getByRole('button', { name: 'Open reply' }))
    await expect(args.onNavigate).toHaveBeenCalledWith(
      {
        paperId: original,
        discussion: direct.discussionId,
        reply: response.replyId,
      },
      response.replyId,
    )
    const source = canvas.getByRole('link', { name: 'Page 4' })
    await expect(source).toHaveAttribute(
      'href',
      '/papers/' + analysis + '?version=' + third.versionId + '&page=4#reader',
    )
    source.focus()
    await userEvent.keyboard('{Enter}')
    await expect(args.onNavigate).toHaveBeenLastCalledWith(
      expect.objectContaining({
        paperId: analysis,
        version: third.versionId,
        page: 4,
        trail: [expect.objectContaining({ paperId: original, impact: true })],
      }),
      'reader',
    )
    await userEvent.click(canvas.getByRole('button', { name: 'Cited by' }))
    await expect(args.onNavigate).toHaveBeenLastCalledWith(
      expect.objectContaining({ impact: undefined, links: 'incoming' }),
      'research',
    )
  },
}
export const MissingPair: Story = {
  args: {
    location: { paperId: original, links: 'incoming', impact: true },
    relationships: { coverage: [], impact: { truncated: false }, links: [] },
  },
}
export const UnresolvedUse: Story = {
  args: {
    location: { paperId: original, links: 'incoming', impact: true },
    relationships: {
      coverage: [],
      impact: { claim: direct.id, truncated: false },
      links: [
        {
          ...direct,
          sources: { ...direct.sources, to: { status: 'unavailable' } },
          trace: { ...direct.trace, status: 'unknown', responses: [] },
        },
      ],
    },
  },
}

export const RequestDoiImport: Story = {
  args: {
    onRequestImport: fn(() => Promise.resolve()),
    relationships: {
      coverage: [],
      links: [
        {
          ...incoming,
          citingId: review,
          citedId: null,
          citedIdentifier: '10.1234/RETENTION.2019',
        },
      ],
    },
  },
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByText('DOI known · No library match')).toBeVisible()
    await expect(
      canvas.getByRole('link', { name: /Open DOI/ }),
    ).toHaveAttribute('href', 'https://doi.org/10.1234/retention.2019')
    await userEvent.click(
      canvas.getByRole('button', { name: 'Request import' }),
    )
    await expect(args.onRequestImport).toHaveBeenCalledWith(
      '10.1234/retention.2019',
    )
  },
}

export const ImportRequestFailed: Story = {
  args: {
    ...RequestDoiImport.args,
    onRequestImport: fn(() => Promise.reject(new Error('Request failed'))),
  },
  play: async ({ canvas, userEvent }) => {
    const button = canvas.getByRole('button', { name: 'Request import' })
    await userEvent.click(button)
    await expect(canvas.getByRole('alert')).toHaveTextContent(
      'Could not request the import',
    )
    await expect(button).toBeEnabled()
  },
}
