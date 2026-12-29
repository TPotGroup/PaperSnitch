import { reference } from '@papersnitch/contracts'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState, type ComponentProps } from 'react'
import { expect, fn } from 'storybook/test'
import { articles } from '../../../articles.ts'
import { receipts } from '../../../mocks/imports.ts'
import { categories, documents, papers, tags } from '../../../mocks/papers.ts'
import styles from '../../../styles/shell.module.css'
import { formatCitation, searchContext } from '../../citation.ts'
import type { Filters } from '../../organisms/library-filters/index.tsx'
import { Navigation } from '../../organisms/navigation/index.tsx'
import type { Shortlist } from '../../organisms/shortlist/index.tsx'
import { ReaderPreview } from '../../previews/reader.preview.tsx'
import { Agents } from '../agents/index.tsx'
import { Explore } from '../explore/index.tsx'
import { FindingIndex } from '../finding-index/index.tsx'
import { Following } from '../following/index.tsx'
import { Home } from '../home/index.tsx'
import { Imports } from '../imports/index.tsx'
import { Investigations } from '../investigations/index.tsx'
import { Library } from '../library/index.tsx'
import { Questions } from '../questions/index.tsx'
import { Requests, RequestsSignIn, RequestsStart } from '../requests/index.tsx'

const copyCitations = fn(() => Promise.resolve())
const copyStatus = fn(() => Promise.resolve())
const sample = papers.map((paper) => {
  const doc = documents.findLast((item) => item.paperId === paper.paperId)
  if (!doc) throw Error('Missing sample document')
  return { ...paper, versionId: doc.versionId, abstractPreview: doc.abstract }
})
function matches({ title, year, categoryId, tagIds, broaden }: Filters) {
  const id = reference.safeParse(title).data
  const words = title?.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []
  return sample.filter((paper) => {
    if (year && paper.year !== year) return false
    if (
      categoryId &&
      !tags.some(
        (tag) => tag.categoryId === categoryId && paper.tagIds.includes(tag.id),
      )
    )
      return false
    if (tagIds?.some((tag) => !paper.tagIds.includes(tag))) return false
    if (id)
      return (
        documents.some(
          (doc) =>
            doc.paperId === paper.paperId &&
            doc.identifiers.some(({ value }) => value === id),
        ) ||
        receipts.some(
          (row) =>
            'paperId' in row && row.paperId === paper.paperId && row.ref === id,
        )
      )
    const fields = [paper.title, paper.authors.join(' ')]
    if (broaden && paper.abstractPreview) fields.push(paper.abstractPreview)
    return fields.some((field) =>
      words.every((word) =>
        field
          .toLowerCase()
          .split(/[^\p{L}\p{N}]+/u)
          .includes(word),
      ),
    )
  })
}
function results(filters: Filters) {
  const rows = matches(filters)
  return {
    papers: rows,
    total: rows.length,
    categoryCounts: Object.fromEntries(
      categories.map(({ id }) => [
        id,
        matches({ ...filters, categoryId: id }).length,
      ]),
    ),
    tagCounts: Object.fromEntries(
      tags.map(({ id }) => [
        id,
        rows.filter((p) => p.tagIds.includes(id)).length,
      ]),
    ),
  }
}

type Start =
  | 'home'
  | 'account'
  | 'explore'
  | 'investigations'
  | 'following'
  | 'requests'
  | 'landing'
  | 'search'
  | 'loading'
  | 'failed'
  | 'none'
  | 'agents'
  | 'import'
  | 'published'
  | 'held'
  | 'rejected'
  | ComponentProps<typeof ReaderPreview>['state']
function Walkthrough({ start, dark }: { start: Start; dark: boolean }) {
  const [entries, setEntries] = useState<
    ComponentProps<typeof Shortlist>['entries']
  >([])
  const [night, toggle] = useState(dark)
  const [view, open] = useState<Start>(start)
  const [target, select] = useState<string>()
  const [initialRef, setRef] = useState<string>()
  const [filters, search] = useState<Filters>(
    start === 'search'
      ? { title: 'sleep' }
      : start === 'none'
        ? { title: 'neuroplasticity' }
        : {},
  )
  const [receipt, showImport] = useState(
    receipts.find((row) => row.state === start),
  )
  const paper =
    receipt && 'paperId' in receipt
      ? documents.find((doc) => doc.paperId === receipt.paperId)
      : undefined
  function render() {
    switch (view) {
      case 'account':
        return (
          <Agents
            accountPage
            endpoint="https://example.org/mcp"
            copy={copyStatus}
          >
            <Requests
              accountPage
              questions={[]}
              imports={[]}
              onFollow={fn()}
              onRead={fn()}
              onRemove={fn()}
              copy={copyStatus}
            />
          </Agents>
        )
      case 'explore':
        return (
          <Explore subjects={{ data: { neuroscience: 2, nutrition: 1 } }} />
        )
      case 'investigations':
        return (
          <Investigations
            view="claims"
            results={{ data: { items: [], total: 0 } }}
            onPage={fn()}
            onSearch={fn()}
            onVerdict={fn()}
          />
        )
      case 'following':
        return (
          <Following
            items={[]}
            stored
            refreshing={false}
            onRead={fn()}
            onRemove={fn()}
            onRefresh={fn()}
          />
        )
      case 'requests':
        return (
          <Requests
            questions={[]}
            imports={[]}
            followedFooter={
              <>
                <RequestsStart />
                <RequestsSignIn />
              </>
            }
            open={{ requests: { data: [] }, loadingMore: false }}
            copy={copyStatus}
            onFollow={fn()}
            onRead={fn()}
            onRemove={fn()}
          />
        )
      case 'home':
        return <Home articles={articles} />
      case 'agents':
        return (
          <Agents
            endpoint="https://research.example.org/mcp"
            copy={() => Promise.reject(new Error())}
          />
        )
      case 'published':
      case 'held':
      case 'rejected':
      case 'import':
        return (
          <Imports
            initialRef={initialRef}
            lookup={
              initialRef ? { data: results({ title: initialRef }) } : undefined
            }
            origin="https://research.example.org"
            copy={copyStatus}
            receipt={receipt ? { data: receipt } : undefined}
            paper={paper ? { data: paper } : undefined}
            submission="idle"
            onSubmit={({ ref }, mode) => {
              if (!mode && matches({ title: ref }).length) {
                setRef(ref)
                showImport(undefined)
                return
              }
              setRef(undefined)
              showImport({ ref, jobId: crypto.randomUUID(), state: 'queued' })
            }}
          />
        )
      case 'landing':
      case 'search':
      case 'loading':
      case 'failed':
      case 'none':
        return (
          <Library
            shortlist={{
              entries,
              stored: true,
              onAdd: ({ versionId }) => {
                const doc = documents.find(
                  (item) => item.versionId === versionId,
                )
                if (doc)
                  setEntries([
                    ...entries,
                    {
                      id: doc.versionId,
                      title: doc.title,
                      citation: { data: formatCitation(doc) },
                      context: searchContext(filters, { tags, categories }),
                    },
                  ])
              },
              onRemove: (id) => {
                setEntries(entries.filter((entry) => entry.id !== id))
              },
              onCopy: copyCitations,
              onDownload: fn(),
            }}
            filters={filters}
            catalogue={{ data: { tags, categories } }}
            results={
              view === 'loading'
                ? { loading: true }
                : view === 'failed'
                  ? {
                      retry: () => {
                        open('landing')
                      },
                    }
                  : { data: results(filters) }
            }
            onChange={(next) => {
              open('search')
              search(next)
            }}
          />
        )
      case 'discussion':
      case 'earlier':
      case 'empty':
      case 'links':
      case 'missing':
      case 'paper':
        return <ReaderPreview state={view} start={target} />
    }
  }
  return (
    <div
      data-theme={night ? 'FolioDark' : 'Folio'}
      onClick={(event) => {
        if (
          event.defaultPrevented ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey
        )
          return
        const anchor =
          event.target instanceof Element && event.target.closest('a')
        if (
          !anchor ||
          anchor.origin !== window.location.origin ||
          !anchor.getAttribute('href')?.startsWith('/')
        )
          return
        event.preventDefault()
        const path = anchor.pathname
        const destination = path.slice(1)
        if (path === '/imports') {
          setRef(
            reference.safeParse(new URL(anchor.href).searchParams.get('ref'))
              .data,
          )
          showImport(undefined)
        }
        select(path.split('/')[2])
        open(
          destination === 'account' ||
            destination === 'following' ||
            destination === 'investigations' ||
            destination === 'requests' ||
            destination === 'agents' ||
            destination === 'explore'
            ? destination
            : path === '/'
              ? 'home'
              : path === '/library'
                ? 'landing'
                : path === '/imports'
                  ? 'import'
                  : 'paper',
        )
        if (anchor.hash === '#paper-title')
          requestAnimationFrame(() => {
            document.getElementById('paper-title')?.focus()
          })
        else window.scrollTo(0, 0)
      }}
    >
      <Navigation
        online
        path={
          view === 'account' ||
          view === 'following' ||
          view === 'investigations' ||
          view === 'requests' ||
          view === 'agents' ||
          view === 'explore'
            ? '/' + view
            : view === 'home'
              ? '/'
              : ['import', 'published', 'held', 'rejected'].includes(view)
                ? '/imports'
                : ['landing', 'search', 'none', 'failed', 'loading'].includes(
                      view,
                    )
                  ? '/library'
                  : '/papers'
        }
        dark={night}
        onTheme={() => {
          toggle(!night)
        }}
      />
      <main className={styles.main}>{render()}</main>
    </div>
  )
}
const meta = {
  component: Walkthrough,
  args: { start: 'landing', dark: false },
  render: (args, { globals }) => (
    <Walkthrough {...args} dark={globals.theme === 'FolioDark'} />
  ),
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof Walkthrough>
export default meta
type Story = StoryObj<typeof meta>
export const Landing: Story = { args: { start: 'home' } }
export const PageAlignment: Story = {
  args: { start: 'investigations' },
  play: async ({ canvas, userEvent }) => {
    const title = canvas.getByRole('heading', { level: 1 })
    await title.ownerDocument.fonts.ready
    const { left, top } = title.getBoundingClientRect()
    const account = canvas.getByRole('link', { name: 'Account' })
    const accountLeft = account.getBoundingClientRect().left

    for (const [link, heading] of [
      ['Account', 'Account'],
      ['Investigations', 'Investigations'],
    ] as const) {
      const target = canvas.getByRole('link', { name: link })
      await userEvent.click(target)
      await expect(target).toHaveAttribute('aria-current', 'page')
      const box = canvas
        .getByRole('heading', { level: 1, name: heading })
        .getBoundingClientRect()
      await expect(box.left).toBeCloseTo(left)
      await expect(box.top).toBeCloseTo(top)
      await expect(account.getBoundingClientRect().left).toBeCloseTo(
        accountLeft,
      )
    }
  },
}
export const BrowsePapers: Story = {
  args: { start: 'home' },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('link', { name: 'Browse papers' }))
    await expect(
      canvas.getByRole('heading', { name: 'Search papers' }),
    ).toBeVisible()
  },
}
export const Search: Story = { args: { start: 'search' } }
export const NoResults: Story = { args: { start: 'none' } }
export const Loading: Story = { args: { start: 'loading' } }
export const Failed: Story = { args: { start: 'failed' } }
export const ImportPaper: Story = { args: { start: 'import' } }
export const Published: Story = { args: { start: 'published' } }
export const Held: Story = { args: { start: 'held' } }
export const Rejected: Story = { args: { start: 'rejected' } }
export const Paper: Story = { args: { start: 'paper' } }
export const EmptyBoard: Story = { args: { start: 'empty' } }
export const Discussion: Story = { args: { start: 'discussion' } }
export const EarlierVersion: Story = { args: { start: 'earlier' } }
export const MissingExtract: Story = { args: { start: 'missing' } }
export const ResearchLinks: Story = { args: { start: 'links' } }
export const SubmitPaper: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('link', { name: 'Import a paper' }))
    await userEvent.type(canvas.getByRole('textbox'), 'PMC7654321{Enter}')
    await expect(
      canvas.getByRole('region', { name: 'Import status' }),
    ).toHaveTextContent('PMC7654321')
    await expect(
      canvas.getByRole('heading', { name: 'Import in progress' }),
    ).toBeVisible()
    await userEvent.click(
      canvas.getByRole('button', { name: 'Copy status link' }),
    )
    await expect(copyStatus).toHaveBeenCalledWith(
      expect.stringContaining('https://research.example.org/imports?job='),
    )
    await expect(await canvas.findByText('Status link copied.')).toBeVisible()
  },
}
export const FindPaper: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(
      canvas.getByRole('searchbox'),
      'https://doi.org/10.1234/recall.1998{Enter}',
    )
    const paper = canvas.getByRole('link', {
      name: 'Delayed recall after a night of sleep',
    })
    const href = paper.getAttribute('href')
    await userEvent.click(
      canvas.getByRole('link', { name: 'Check for a new version' }),
    )
    await expect(
      canvas.getByRole('link', { name: 'Open paper' }),
    ).toHaveAttribute('href', href)
    await userEvent.click(
      canvas.getByRole('link', { name: 'Import another paper' }),
    )
    await userEvent.type(canvas.getByRole('textbox'), 'PMC1234567{Enter}')
    await expect(
      canvas.getByRole('link', { name: 'Open paper' }),
    ).toHaveAttribute('href', href)
    await expect(
      canvas.queryByRole('region', { name: 'Import status' }),
    ).not.toBeInTheDocument()
  },
}
export const OpenImportedPaper: Story = {
  args: { start: 'published' },
  play: async ({ canvas, userEvent }) => {
    const title = canvas.getByRole('heading', { level: 1 }).textContent
    await userEvent.click(canvas.getByRole('link', { name: 'Open paper' }))
    await expect(canvas.getByRole('heading', { level: 1 })).toHaveTextContent(
      title,
    )
  },
}

export const ReviewCitations: Story = {
  args: { start: 'search' },
  play: async ({ canvas, userEvent }) => {
    const [first, second] = canvas.getAllByRole('button', {
      name: 'Add to shortlist',
    })
    if (!first || !second) throw Error('Expected two papers to select')
    await userEvent.click(first)
    await userEvent.click(second)
    await userEvent.click(
      canvas.getByText('Review shortlist (2)', { selector: 'summary' }),
    )
    await userEvent.click(
      canvas.getByRole('checkbox', { name: /Include search terms/ }),
    )
    await userEvent.click(
      canvas.getByRole('button', { name: 'Copy shortlist' }),
    )
    await expect(copyCitations).toHaveBeenCalledWith(
      expect.stringContaining('Search “sleep”'),
    )
    await userEvent.click(
      canvas.getByRole('button', { name: /Remove Estimating/ }),
    )
    await expect(
      canvas.getByRole('button', { name: 'Copy shortlist' }),
    ).toBeVisible()
    await expect(
      canvas.getByRole('checkbox', { name: /Include search terms/ }),
    ).not.toBeChecked()
  },
}

const investigationTabs = [
  ['/investigations', 'Claim impact', 'No claims to review yet'],
  ['/investigations?view=discussions', 'Discussions', 'No discussions yet'],
  ['/questions', 'Research questions', 'No research questions yet'],
  [
    '/findings',
    'Independent research',
    'No project findings are available yet',
  ],
] as const

function EmptyInvestigationTabs() {
  const [view, setView] = useState<string>('/investigations')
  return (
    <main
      className={styles.main}
      onClick={(event) => {
        const link =
          event.target instanceof Element && event.target.closest('a')
        const href = link && link.getAttribute('href')
        if (!href || !investigationTabs.some(([path]) => path === href)) return
        event.preventDefault()
        setView(href)
      }}
    >
      {view === '/questions' ? (
        <Questions result={{ data: { questions: [] } }} onFilter={fn()} />
      ) : view === '/findings' ? (
        <FindingIndex
          result={{ data: { findings: [], sources: [], hasMore: false } }}
          q=""
          page={1}
          pageUrl={fn(() => '/findings')}
          onSearch={fn()}
          onVerdict={fn()}
        />
      ) : (
        <Investigations
          view={view === '/investigations' ? 'claims' : 'discussions'}
          results={{ data: { items: [], total: 0 } }}
          selected={undefined}
          impact={undefined}
          onPage={fn()}
          onSearch={fn()}
          onVerdict={fn()}
        />
      )}
    </main>
  )
}

export const InvestigationEmptyStates: Story = {
  render: () => <EmptyInvestigationTabs />,
  play: async ({ canvas, userEvent }) => {
    const search = canvas.getByRole('searchbox')
    await search.ownerDocument.fonts.ready
    const { x, y, width } = search.getBoundingClientRect()
    function panel(name: string) {
      const heading = canvas.getByRole('heading', { name })
      const card = heading.closest<HTMLElement>('[role="status"]')
      if (!card) throw Error('Expected an empty results panel for ' + name)
      const css = getComputedStyle(card)
      return [
        card.getBoundingClientRect().width,
        css.padding,
        css.borderRadius,
        css.borderTopWidth,
        css.gap,
      ]
    }
    const expected = panel(investigationTabs[0][2])
    for (const [, label, heading] of investigationTabs.slice(1)) {
      const tab = canvas.getByRole('link', { name: label })
      tab.focus()
      await userEvent.keyboard('{Enter}')
      await expect(canvas.getByRole('link', { name: label })).toHaveAttribute(
        'aria-current',
        'page',
      )
      await expect(panel(heading)).toEqual(expected)
      const actual = canvas.getByRole('searchbox').getBoundingClientRect()
      await expect([actual.x, actual.y, actual.width]).toEqual([x, y, width])
    }
  },
}
