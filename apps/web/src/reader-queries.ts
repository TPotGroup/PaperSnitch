import { useQueries, useQuery } from '@tanstack/react-query'
import { fetchThread } from './api/discussions/get-thread.ts'
import { fetchDiscussions } from './api/discussions/list-discussions.ts'
import { fetchTitle } from './api/papers/get-paper.ts'
import { fetchLinks } from './api/papers/list-links.ts'
import { fetchReactions } from './api/reactions/get-reactions.ts'
import type { Panel, ReaderLocation } from './ui/reader.ts'

export function useResearch({
  paperId,
  links,
  library,
  impact,
  claim,
  cursor,
  discussion,
}: ReaderLocation): Panel {
  const view: Parameters<typeof fetchLinks>[1]['view'] =
    impact && links === 'incoming' ? 'impact' : library ? 'library' : 'papers'
  const filters = links
    ? {
        direction: links,
        cursor,
        view,
        claim: view === 'impact' ? claim : undefined,
      }
    : undefined
  const result = useQuery({
    queryKey: filters
      ? ['links', paperId, filters]
      : discussion
        ? ['thread', discussion]
        : ['discussions', paperId, cursor],
    queryFn: async ({ signal }): Promise<Panel> => {
      if (filters)
        return {
          kind: 'links',
          relationships: await fetchLinks(paperId, filters, signal),
        }
      if (discussion)
        return {
          kind: 'discussion',
          thread: await fetchThread(discussion, signal),
        }
      return {
        kind: 'board',
        board: await fetchDiscussions(paperId, cursor, signal),
      }
    },
  })
  if (result.isError)
    return {
      kind: 'error',
      onRetry: () => {
        void result.refetch()
      },
    }
  return result.data ?? { kind: 'loading' }
}

function relatedPapers(panel: Panel) {
  if (panel.kind === 'links')
    return panel.relationships.links.flatMap((link) =>
      link.kind === 'citation' || link.trace
        ? []
        : [link.fromPaperId, link.toPaperId],
    )
  if (panel.kind !== 'discussion') return []
  const { discussion, replies } = panel.thread
  return [
    discussion.paperId,
    ...[discussion, ...replies].flatMap((message) => [
      ...message.passages.map((p) => p.paperId),
      ...message.analyses.flatMap(({ from, to }) => [from.paperId, to.paperId]),
    ]),
  ]
}

export function useRelatedTitles(
  { paperId, trail = [] }: ReaderLocation,
  panel: Panel,
) {
  const ids = new Set([
    ...trail.map((step) => step.paperId),
    ...relatedPapers(panel),
  ])
  ids.delete(paperId)
  const results = useQueries({
    queries: Array.from(ids)
      .slice(0, 32)
      .map((id) => ({
        queryKey: ['title', id],
        queryFn: async ({ signal }: { signal: AbortSignal }) => ({
          id,
          title: await fetchTitle(id, signal),
        }),
        staleTime: 5 * 60_000,
      })),
  })
  const titles: Record<string, string> = {}
  for (const { data } of results) if (data) titles[data.id] = data.title
  return titles
}

export function useReactions(paperId: string, panel: Panel) {
  const requests: Parameters<typeof fetchReactions>[0][] = [
    { kind: 'paper', ids: [paperId] },
  ]
  if (panel.kind === 'discussion') {
    const { discussion, replies } = panel.thread
    requests.push({ kind: 'discussion', ids: [discussion.discussionId] })
    for (let i = 0; i < replies.length; i += 100) {
      requests.push({
        kind: 'reply',
        ids: replies.slice(i, i + 100).map((reply) => reply.replyId),
      })
    }
  }
  const results = useQueries({
    queries: requests.map((request) => ({
      queryKey: ['reactions', request],
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        fetchReactions(request, signal),
    })),
  })
  return results.flatMap((result) => result.data?.items ?? [])
}
