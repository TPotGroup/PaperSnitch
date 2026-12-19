import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState, type ComponentProps } from 'react'
import { expect } from 'storybook/test'
import { receipts } from '../../../mocks/imports.ts'
import { categories, documents, papers, tags } from '../../../mocks/papers.ts'
import styles from '../../../styles/shell.module.css'
import type { Filters } from '../../organisms/library-filters/index.tsx'
import { Navigation } from '../../organisms/navigation/index.tsx'
import { ReaderPreview } from '../../previews/reader.preview.tsx'
import { Agents } from '../agents/index.tsx'
import { Imports } from '../imports/index.tsx'
import { Library } from '../library/index.tsx'

type Start =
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
  const [night, toggle] = useState(dark)
  const [view, open] = useState<Start>(start)
  const [target, select] = useState<string>()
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
  const matches = papers.filter(
    (p) =>
      p.title.toLowerCase().includes(filters.title?.toLowerCase() ?? '') &&
      (!filters.year || p.year === filters.year) &&
      (!filters.categoryId ||
        tags.some(
          (t) => t.categoryId === filters.categoryId && p.tagIds.includes(t.id),
        )) &&
      filters.tagIds?.every((id) => p.tagIds.includes(id)) !== false,
  )
  function render() {
    switch (view) {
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
            receipt={receipt ? { data: receipt } : undefined}
            paper={paper ? { data: paper } : undefined}
            submission="idle"
            onSubmit={({ ref }) => {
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
                  : { data: { papers: matches } }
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
        if (path === '/imports') showImport(undefined)
        select(path.split('/')[2])
        open(
          path === '/'
            ? 'landing'
            : path === '/imports'
              ? 'import'
              : path === '/agents'
                ? 'agents'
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
          view === 'agents'
            ? '/agents'
            : ['import', 'published', 'held', 'rejected'].includes(view)
              ? '/imports'
              : ['landing', 'search', 'none', 'failed', 'loading'].includes(
                    view,
                  )
                ? '/'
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
export const Landing: Story = {}
export const Search: Story = { name: 'Library', args: { start: 'search' } }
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
    await userEvent.type(canvas.getByRole('textbox'), 'PMC1234567{Enter}')
    await expect(
      canvas.getByRole('region', { name: 'Import status' }),
    ).toHaveTextContent('PMC1234567')
    await expect(
      canvas.getByRole('heading', { name: 'Import in progress' }),
    ).toBeVisible()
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
