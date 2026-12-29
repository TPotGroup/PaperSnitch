import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { FindingIndex } from './index.tsx'

const meta = {
  component: FindingIndex,
  args: {
    q: '',
    page: 1,
    pageUrl: (page) => '/findings?page=' + String(page),
    onSearch: fn(),
    onVerdict: fn(),
  },
} satisfies Meta<typeof FindingIndex>
export default meta
type Story = StoryObj<typeof meta>

const indexed = {
  data: {
    hasMore: false,
    sources: [
      {
        id: 'audit-science',
        name: 'Audit Science',
        methodology: 'https://audit.science/methodology',
        refreshedAt: '2026-12-26T12:00:00Z',
        pausedUntil: null,
      },
    ],
    findings: [
      {
        sourceId: 'audit-science',
        id: '42',
        title: 'Two panels show the same measurements',
        url: 'https://audit.science/finding/42',
        publishedAt: '2026-12-25T12:00:00Z',
        revisedAt: '2026-12-25T16:00:00Z',
        withdrawn: false,
        priorRevisions: [],
        papers: [
          {
            title: 'A study of visual recall',
            doi: '10.1234/recall.1998',
            pmcid: null,
            pmid: null,
            paperId: null,
            ambiguous: false,
          },
        ],
      },
    ],
  },
}
export const LinkedVerdict: Story = {
  args: { result: indexed, project: 'audit-science', verdict: 'contradicted' },
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByText('Source: Audit Science')).toBeVisible()
    const filter = canvas.getByRole('combobox', {
      name: 'Linked claim check outcome',
    })
    await expect(filter).toHaveValue('contradicted')
    await userEvent.selectOptions(filter, 'none')
    await expect(args.onVerdict).toHaveBeenCalledWith('none')
  },
}
export const Indexed: Story = {
  args: {
    result: indexed,
  },
  play: async ({ canvas, userEvent, args }) => {
    await expect(
      canvas.getByRole('link', {
        name: 'Two panels show the same measurements',
      }),
    ).toHaveAttribute('href', 'https://audit.science/finding/42')
    await expect(canvas.getByText(/No library match/)).toBeVisible()
    await expect(
      canvas.getByRole('link', { name: 'Open source paper' }),
    ).toHaveAttribute('href', 'https://doi.org/10.1234/recall.1998')
    const search = canvas.getByRole('searchbox')
    const projects = canvas.getByRole('link', {
      name: 'Browse independent projects',
    })
    await expect(search.getBoundingClientRect().bottom).toBeLessThan(
      projects.getBoundingClientRect().top,
    )
    await userEvent.type(search, 'recall')
    await userEvent.click(canvas.getByRole('button', { name: 'Search' }))
    await expect(args.onSearch).toHaveBeenCalledWith('recall')
  },
}
export const Empty: Story = {
  args: { result: { data: { sources: [], findings: [], hasMore: false } } },
}
export const Loading: Story = { args: { result: { loading: true } } }
export const Failure: Story = { args: { result: { retry: fn() } } }

export const Matched: Story = {
  args: {
    result: {
      data: {
        ...indexed.data,
        findings: indexed.data.findings.map((finding) => ({
          ...finding,
          papers: finding.papers.map((paper) => ({
            ...paper,
            paperId: '11111111-1111-4111-8111-111111111111',
          })),
        })),
      },
    },
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('link', { name: 'Request a check' }),
    ).toHaveAttribute(
      'href',
      '/papers/11111111-1111-4111-8111-111111111111#ask',
    )
  },
}

export const NoMatches: Story = {
  args: { ...Empty.args, q: 'visual recall' },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('link', { name: 'Search the paper library' }),
    ).toHaveAttribute('href', '/library?title=visual+recall')
  },
}

export const PaperOnly: Story = {
  args: { ...Empty.args, paper: '11111111-1111-4111-8111-111111111111' },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('link', { name: 'Search all papers' }),
    ).toHaveAttribute('href', '/findings')
  },
}

export const Project: Story = {
  args: {
    project: 'audit-science',
    q: 'panels',
    page: 2,
    clearUrl: '/projects/audit-science',
    pageUrl: (page) => '/projects/audit-science?q=panels&page=' + String(page),
    result: { data: { ...indexed.data, hasMore: true } },
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('navigation', { name: 'Breadcrumb' }),
    ).toBeVisible()
    await expect(
      canvas.getByRole('link', { name: /GitHub repository/ }),
    ).toHaveAttribute('href', 'https://github.com/marcusbuffett/science-audit')
    await expect(
      canvas.getByText('Published 2026-12-25', { exact: true }),
    ).toBeVisible()
    await expect(
      canvas.queryByText(/Updated 2026-12-25/),
    ).not.toBeInTheDocument()
    await expect(
      canvas.queryByRole('link', { name: 'Audit Science' }),
    ).not.toBeInTheDocument()

    await expect(
      canvas.getByRole('heading', { name: 'Audit Science' }),
    ).toBeVisible()
    await expect(
      canvas.getByRole('link', { name: 'Clear search' }),
    ).toHaveAttribute('href', '/projects/audit-science')
    await expect(
      canvas.getByRole('link', { name: 'Next page' }),
    ).toHaveAttribute('href', '/projects/audit-science?q=panels&page=3')
    await expect(
      canvas.getByRole('heading', {
        name: 'Want to add an independent project?',
      }),
    ).toBeVisible()
  },
}

export const MissingProject: Story = {
  args: { project: 'missing-project', result: indexed },
}
