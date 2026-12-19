import { paperId, paperTitle, versionId } from '@papersnitch/contracts'
import { useQueries } from '@tanstack/react-query'
import { useState } from 'react'
import { z } from 'zod'
import { fetchPaperDetails } from './api/papers/get-paper.ts'
import { result } from './result.ts'
import { formatCitation, searchContext } from './ui/citation.ts'
import type { Catalogue, LibraryPaper } from './ui/data.ts'
import type { Filters } from './ui/organisms/library-filters/index.tsx'

const key = 'papersnitch:shortlist'
const selection = z.strictObject({
  paperId,
  versionId,
  title: paperTitle,
  context: z.string(),
})
type Selection = z.infer<typeof selection>

function restore(): Selection[] {
  try {
    return selection
      .array()
      .parse(JSON.parse(sessionStorage.getItem(key) ?? '[]'))
  } catch {
    return []
  }
}

export function useShortlist(filters: Filters, catalogue?: Catalogue) {
  const [items, setItems] = useState(restore)
  const [stored, setStored] = useState(true)
  function update(next: Selection[]) {
    setItems(next)
    try {
      if (next.length) sessionStorage.setItem(key, JSON.stringify(next))
      else sessionStorage.removeItem(key)
      setStored(true)
    } catch {
      setStored(false)
    }
  }
  const requests = useQueries({
    queries: items.map((item) => ({
      queryKey: ['paperDetails', item.paperId, item.versionId],
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        fetchPaperDetails(item.paperId, signal, item.versionId),
      select: (paper: Awaited<ReturnType<typeof fetchPaperDetails>>) =>
        formatCitation(paper),
      staleTime: Infinity,
    })),
  })
  const entries = items.map((item, i) => ({
    id: item.versionId,
    title: item.title,
    context: item.context,
    citation: requests[i] ? result(requests[i]) : { loading: true as const },
  }))
  return {
    entries,
    stored,
    onAdd: (paper: LibraryPaper) => {
      if (paper.versionId)
        update([
          ...items,
          {
            paperId: paper.paperId,
            versionId: paper.versionId,
            title: paper.title,
            context: searchContext(filters, catalogue),
          },
        ])
    },
    onRemove: (id: string) => {
      update(items.filter((item) => item.versionId !== id))
    },
  }
}

export function downloadShortlist(text: string) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(
    new Blob([text], { type: 'text/plain;charset=utf-8' }),
  )
  link.download = 'papersnitch-citations.txt'
  link.click()
  window.setTimeout(() => {
    URL.revokeObjectURL(link.href)
  }, 1000)
}
