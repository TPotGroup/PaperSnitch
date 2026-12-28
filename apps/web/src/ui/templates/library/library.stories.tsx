import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import {
  categories,
  first,
  original,
  papers,
  tags,
} from '../../../mocks/papers.ts'
import { Library } from './index.tsx'

const meta = {
  component: Library,
  args: {
    catalogue: { data: { tags, categories } },
    results: {
      data: {
        papers,
        total: 3,
        tagCounts: { memory: 2, cognition: 2, review: 2 },
        categoryCounts: { neuroscience: 2, psychology: 2 },
      },
    },
    filters: {},
    onChange: fn(),
  },
} satisfies Meta<typeof Library>
export default meta
type Story = StoryObj<typeof meta>
const source = {
  name: 'PubMed Central',
  url: 'https://pmc.ncbi.nlm.nih.gov/',
  description: 'Search papers indexed from the PubMed Central archive.',
}
export const Source: Story = {
  args: { source },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('heading', { name: 'PubMed Central' }),
    ).toBeVisible()
    await expect(canvas.getByText('Source: PubMed Central')).toBeVisible()
    await expect(
      canvas.getByRole('link', { name: 'Paper sources' }),
    ).toHaveAttribute('href', '/sources')
    await expect(
      canvas.getByRole('heading', { name: 'Want to add a paper source?' }),
    ).toBeVisible()
  },
}
export const EmptySource: Story = {
  args: { source, results: { data: { papers: [], total: 0 } } },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('heading', { name: 'No papers from this source yet' }),
    ).toBeVisible()
    await expect(canvas.getByRole('searchbox')).toBeVisible()
  },
}
export const Results: Story = {
  play: async ({ canvas, args, userEvent }) => {
    await expect(canvas.getByText('3 papers')).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Filters' }))
    await userEvent.selectOptions(
      canvas.getByRole('combobox', { name: 'Add a tag' }),
      'memory',
    )
    await expect(args.onChange).toHaveBeenCalledWith(
      expect.objectContaining({ tagIds: ['memory'] }),
      false,
    )
  },
}
export const NeedsClassification: Story = {
  args: {
    filters: { needs: 'classification' },
    results: {
      data: { papers: [{ ...first, year: 1998, tagIds: [] }], total: 1 },
    },
  },
  play: async ({ canvas, args, userEvent }) => {
    const link = canvas.getByRole('link', { name: 'Suggest a subject or tags' })
    const url = new URL(link.getAttribute('href') ?? '')
    await expect(url.pathname).toBe('/TPotGroup/PaperSnitch/issues/new')
    await expect(url.searchParams.get('body')).toContain(
      '/papers/' + first.paperId,
    )
    await userEvent.click(
      canvas.getByRole('button', { name: 'Remove Needs classification' }),
    )
    await expect(args.onChange).toHaveBeenCalledWith(
      expect.objectContaining({ needs: undefined }),
      false,
    )
  },
}
export const FollowTopic: Story = {
  args: { filters: { tagIds: ['memory'], categoryId: 'neuroscience' } },
  play: async ({ canvas, userEvent }) => {
    await expect(
      canvas.getByRole('button', { name: 'Follow Neuroscience' }),
    ).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Follow Memory' }))
    await expect(
      await canvas.findByRole('link', { name: 'View updates' }),
    ).toHaveAttribute('href', '/following')
    await userEvent.click(
      canvas.getByRole('button', { name: 'Unfollow Memory' }),
    )
    await expect(
      await canvas.findByRole('button', { name: 'Follow Memory' }),
    ).toBeVisible()
  },
}
export const NoMatch: Story = {
  args: {
    filters: { title: 'Episodic encoding' },
    results: { data: { papers: [], total: 0 } },
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('heading', {
        name: 'No papers match “Episodic encoding”',
      }),
    ).toBeVisible()
    await expect(
      canvas.getByRole('link', { name: 'import the paper' }),
    ).toHaveAttribute('href', '/imports')
  },
}
export const FiltersOnly: Story = {
  args: {
    filters: { year: 2024 },
    results: { data: { papers: [], total: 0 } },
  },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(
      canvas.getByRole('button', { name: 'Show all papers' }),
    )
    await expect(args.onChange).toHaveBeenCalledWith({})
  },
}
export const BroadenSearch: Story = {
  args: {
    filters: { title: 'sleep', categoryId: 'psychology', year: 2024 },
    results: { data: { papers: [], total: 0 } },
  },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(
      canvas.getByRole('button', { name: 'Remove the filters' }),
    )
    await expect(args.onChange).toHaveBeenCalledWith({
      title: 'sleep',
      broaden: undefined,
    })
    await userEvent.click(
      canvas.getByRole('button', { name: 'Search abstracts too' }),
    )
    await expect(args.onChange).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'sleep', broaden: 'abstract' }),
    )
  },
}
export const ExactMatch: Story = {
  args: {
    filters: { title: '10.1234/recall.1998' },
    results: {
      data: {
        papers: [{ ...first, year: 1998, abstractPreview: first.abstract }],
        total: 1,
      },
    },
  },
  play: async ({ canvas, userEvent }) => {
    await expect(
      canvas.getByRole('heading', { name: 'Search results' }),
    ).toBeVisible()
    await expect(canvas.getByText('1 paper')).toBeVisible()
    await expect(
      canvas.getByRole('link', { name: 'Check for a new version' }),
    ).toHaveAttribute('href', '/imports?ref=10.1234%2Frecall.1998')
    await userEvent.click(canvas.getByText('Abstract'))
    await expect(
      canvas.getByRole('link', { name: 'Read from page 1' }),
    ).toHaveAttribute(
      'href',
      '/papers/' + first.paperId + '?version=' + first.versionId + '&page=1',
    )
  },
}
export const UnknownReference: Story = {
  args: {
    filters: { title: 'PMC12345' },
    results: { data: { papers: [], total: 0 } },
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('link', { name: 'Import this reference' }),
    ).toHaveAttribute('href', '/imports?ref=PMC12345')
  },
}
export const Empty: Story = {
  args: { results: { data: { papers: [] } } },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('heading', { name: 'The library has no papers yet' }),
    ).toBeVisible()
    await expect(
      canvas.getByRole('link', { name: 'Import a paper' }),
    ).toHaveAttribute('href', '/imports')
    await expect(canvas.queryByRole('search')).not.toBeInTheDocument()
  },
}
export const Loading: Story = { args: { results: { loading: true } } }
export const Failure: Story = { args: { results: { retry: fn() } } }
export const LongTitle: Story = {
  args: {
    results: {
      data: {
        papers: [
          {
            title:
              'The distribution of delayed recall scores in adults after sleep deprivation across multiple independent study populations',
            paperId: original,
            authors: [
              'Mira Ellis',
              'Theo Vale',
              'Jana Alvarez',
              'Noah Vandenberg',
              'Maryam Arif',
              'Lei Min',
              'Sonja Davies',
              'Elise Beaumont',
            ],
            year: null,
            tagIds: ['memory', 'review'],
          },
        ],
        nextCursor: original,
        total: 2,
      },
    },
  },
}
