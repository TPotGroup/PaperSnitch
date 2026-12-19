import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState, type ComponentProps } from 'react'
import { expect } from 'storybook/test'
import { imports, receipts } from '../../../mocks/imports.ts'
import { categories, papers, tags } from '../../../mocks/papers.ts'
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
  | 'queue'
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
  const [rows, update] = useState(receipts)
  const [queue, filter] = useState<ComponentProps<typeof Imports>['filters']>({
    job: receipts.find((row) => row.state === start)?.jobId,
  })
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
  const receipt = rows.find((r) => r.jobId === queue.job)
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
      case 'queue':
        return (
          <Imports
            filters={queue}
            onChange={filter}
            receipt={receipt ? { data: receipt } : undefined}
            queue={{
              data: {
                imports: rows
                  .filter((row) => !queue.state || row.state === queue.state)
                  .map(({ ref, jobId, state }) => ({
                    ref,
                    jobId,
                    state,
                  })),
              },
            }}
            submission="idle"
            onSubmit={({ ref }) => {
              const jobId = crypto.randomUUID()
              update([{ ref, jobId, state: 'queued' }, ...rows])
              filter({ job: jobId })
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
        select(path.split('/')[2])
        open(
          path === '/'
            ? 'landing'
            : path === '/imports'
              ? 'queue'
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
            : ['queue', 'published', 'held', 'rejected'].includes(view)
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
export const Queue: Story = { args: { start: 'queue' } }
export const Published: Story = { args: { start: 'published' } }
export const Held: Story = { args: { start: 'held' } }
export const Rejected: Story = { args: { start: 'rejected' } }
export const Paper: Story = { args: { start: 'paper' } }
export const EmptyBoard: Story = { args: { start: 'empty' } }
export const Discussion: Story = { args: { start: 'discussion' } }
export const EarlierVersion: Story = { args: { start: 'earlier' } }
export const MissingExtract: Story = { args: { start: 'missing' } }
export const ResearchLinks: Story = { args: { start: 'links' } }
export const OpenReceipt: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('link', { name: 'Submit a paper' }))
    const queued = imports.find((job) => job.state === 'queued')
    if (!queued) throw Error('No queued paper')
    await userEvent.click(
      canvas.getByRole('button', { name: new RegExp(queued.ref) }),
    )
    await expect(
      canvas.getByRole('region', { name: 'Import receipt' }),
    ).toHaveTextContent(queued.jobId)
  },
}
