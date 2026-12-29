import { getTaintingTree, paperId } from '@papersnitch/contracts'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { createFileRoute, useLocation } from '@tanstack/react-router'
import { useCallback } from 'react'
import { documentUrl } from '../api/papers/get-document.ts'
import { fetchPaper } from '../api/papers/get-paper.ts'
import { fetchTags } from '../api/tags/list-tags.ts'
import { readApi } from '../read.ts'
import {
  useReactions,
  useRelatedTitles,
  useResearch,
} from '../reader-queries.ts'
import { useAsk, usePaperRequests } from '../request-queries.ts'
import { result } from '../result.ts'
import { savePassage } from '../shortlist.ts'
import type { Paper } from '../ui/data.ts'
import { LoadState } from '../ui/molecules/load-state/index.tsx'
import { focusEvidence, readerSearch, type Navigate } from '../ui/reader.ts'
import { PaperView } from '../ui/templates/paper/index.tsx'

export const Route = createFileRoute('/papers/$paperId')({
  ssr: false,
  params: { parse: (params) => ({ paperId: paperId.parse(params.paperId) }) },
  validateSearch: readerSearch,
  component: ReaderPage,
})

function ReaderPage() {
  const navigate = Route.useNavigate()
  const location = { ...Route.useParams(), ...Route.useSearch() }
  const { paperId: id, version } = location
  const client = useQueryClient()
  const paper = useQuery({
    queryKey: ['paper', id, version],
    queryFn: ({ signal }) => fetchPaper(id, version, signal),
    initialData: () => {
      if (!version) return undefined
      const current = client.getQueryData<Paper>(['paper', id, undefined])
      return current?.versionId === version ? current : undefined
    },
  })
  const tainting = useQuery({
    queryKey: ['tainting-tree', id],
    queryFn: ({ signal }) =>
      readApi(getTaintingTree, { paperId: id }, {}, signal),
    enabled: !!paper.data,
  })
  const tags = useQuery({
    queryKey: ['tags'],
    queryFn: ({ signal }) => fetchTags(signal),
  })
  const requests = usePaperRequests(paper.data, location)
  const ask = useAsk()
  const panel = useResearch(location)
  const reactions = useReactions(id, panel)
  const titles = useRelatedTitles(location, panel)
  const hash = useLocation({ select: (location) => location.hash })
  const ready = panel.kind !== 'loading'
  const target = hash || location.reply
  const passage = location.excerpt?.join('-')
  const rowTop = location.row?.top
  const focus = useCallback(
    (container: HTMLDivElement | null) => {
      if (
        !container ||
        !target ||
        (!ready && target !== 'reader' && target !== 'tainting-tree')
      )
        return
      const node = document.getElementById(target)
      if (node && container.contains(node))
        focusEvidence(
          node,
          target.startsWith('reference-') ? rowTop : undefined,
        )
    },
    [target, ready, id, version, location.page, passage, rowTop],
  )
  const go: Navigate = ({ paperId, ...search }, focus) => {
    void navigate({
      to: '/papers/$paperId',
      params: { paperId },
      search: {
        ...search,
        impact: search.links === 'incoming' ? search.impact : undefined,
        claim:
          search.links === 'incoming' && search.impact
            ? search.claim
            : undefined,
        row: focus?.startsWith('reference-') ? search.row : undefined,
        library: search.links === 'outgoing' ? search.library : undefined,
      },
      hash: focus ?? '',
      hashScrollIntoView: false,
      resetScroll: false,
    })
  }
  if (!paper.data)
    return (
      <LoadState
        subject="the paper"
        onRetry={
          paper.isError
            ? () => {
                void paper.refetch()
              }
            : undefined
        }
      />
    )
  const { data } = paper
  return (
    <div ref={focus}>
      <PaperView
        paper={data}
        tainting={result(tainting)}
        requests={requests}
        onSave={savePassage}
        location={location}
        previewUrl={documentUrl(id, data.versionId)}
        tags={
          tags.data?.tags.filter((tag) => data.tagIds.includes(tag.id)) ?? []
        }
        titles={{ ...titles, [id]: data.title }}
        panel={panel}
        reactions={reactions}
        onNavigate={go}
        onRequestImport={(ref) =>
          ask.mutateAsync({
            ref,
            question:
              'Can you help import the paper identified by this DOI? Check the import status and look for an eligible PubMed Central copy if needed.',
          })
        }
      />
    </div>
  )
}
