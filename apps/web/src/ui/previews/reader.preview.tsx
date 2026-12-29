import { useState } from 'react'
import { discussions, links, thread } from '../../mocks/discussions.ts'
import {
  documents,
  first,
  original,
  papers,
  revised,
  second,
  tags,
} from '../../mocks/papers.ts'
import { previewUrl } from '../../mocks/pdf.ts'
import {
  focusEvidence,
  type Navigate,
  type Panel,
  type ReaderLocation,
} from '../reader.ts'
import { PaperView } from '../templates/paper/index.tsx'

const discussion = thread.discussion.discussionId
const starts = {
  paper: { paperId: original },
  empty: { paperId: second.paperId },
  discussion: { paperId: original, discussion },
  earlier: { paperId: original, version: first.versionId, page: 8, discussion },
  missing: { paperId: original, version: revised.versionId, page: 3 },
  links: { paperId: second.paperId, links: 'outgoing' },
} satisfies Record<string, ReaderLocation>

export function ReaderPreview({
  state,
  onNavigate,
  start,
  tainting,
}: {
  state: keyof typeof starts
  onNavigate?: Navigate
  start?: string | undefined
  tainting?: Parameters<typeof PaperView>[0]['tainting']
}) {
  const [location, go] = useState<ReaderLocation>(
    start ? { paperId: start } : starts[state],
  )
  const { paperId, version } = location
  const paper =
    documents.findLast(
      (p) => p.paperId === paperId && (!version || p.versionId === version),
    ) ?? first
  const panel: Panel = location.links
    ? {
        kind: 'links',
        relationships: {
          coverage: [
            { source: 'Crossref', versionId: paper.versionId, available: true },
          ],
          links: links.filter((link) => {
            const [from, to] =
              link.kind === 'citation'
                ? [link.citingId, link.citedId]
                : [link.fromPaperId, link.toPaperId]
            return location.links === 'incoming'
              ? to === paperId
              : from === paperId && (!location.library || !!to)
          }),
        },
      }
    : location.discussion
      ? { kind: 'discussion', thread }
      : {
          kind: 'board',
          board: {
            discussions: discussions.filter((item) => item.paperId === paperId),
          },
        }
  return (
    <PaperView
      location={location}
      paper={paper}
      tainting={tainting}
      tags={tags.filter((t) => paper.tagIds.includes(t.id))}
      titles={Object.fromEntries(papers.map((p) => [p.paperId, p.title]))}
      previewUrl={paper === first ? previewUrl : undefined}
      panel={panel}
      reactions={[
        { id: paper.paperId, likes: 4, dislikes: 1 },
        { id: discussion, likes: 2, dislikes: 0 },
      ]}
      onNavigate={(next, focus) => {
        onNavigate?.(next, focus)
        go(next)
        if (focus)
          requestAnimationFrame(() => {
            const element = document.getElementById(focus)
            if (element) focusEvidence(element, next.row?.top)
          })
      }}
    />
  )
}
