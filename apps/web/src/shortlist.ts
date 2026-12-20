import {
  pageNumber,
  paperId,
  paperTitle,
  versionId,
} from '@papersnitch/contracts'
import { useQueries } from '@tanstack/react-query'
import { useState } from 'react'
import { z } from 'zod'
import { fetchPaperDetails } from './api/papers/get-paper.ts'
import { result } from './result.ts'
import { formatCitation, searchContext } from './ui/citation.ts'
import type { Catalogue, LibraryPaper, Paper } from './ui/data.ts'
import type { Filters } from './ui/organisms/library-filters/index.tsx'
import { pageUrl } from './ui/reader.ts'

const key = 'papersnitch:shortlist'
const selection = z.strictObject({
  paperId,
  versionId,
  title: paperTitle,
  context: z.string(),
  passage: z
    .strictObject({
      page: pageNumber,
      excerpt: z.tuple([z.int().nonnegative(), z.int().positive()]),
      quotation: z.string(),
    })
    .optional(),
})
type Selection = z.infer<typeof selection>

function restore(): Selection[] | null {
  try {
    return selection
      .array()
      .parse(JSON.parse(sessionStorage.getItem(key) ?? '[]'))
  } catch {
    return null
  }
}

function selectionId(item: Selection) {
  return item.passage
    ? [item.versionId, item.passage.page, ...item.passage.excerpt].join('/')
    : item.versionId
}

export function savePassage(
  { paperId, versionId, title }: Paper,
  page: number,
  excerpt: [number, number],
  quotation: string,
) {
  const item = {
    paperId,
    versionId,
    title,
    context: 'Saved from the reader',
    passage: { page, excerpt, quotation },
  }
  const items = restore()
  if (!items) return false
  if (items.some((other) => selectionId(other) === selectionId(item)))
    return true
  try {
    sessionStorage.setItem(key, JSON.stringify([...items, item]))
    return true
  } catch {
    return false
  }
}

export function useShortlist(filters: Filters, catalogue?: Catalogue) {
  const [initial] = useState(restore)
  const [items, setItems] = useState(initial ?? [])
  const [stored, setStored] = useState(initial !== null)
  function update(next: Selection[]) {
    setItems(next)
    if (initial === null) return
    try {
      if (next.length) sessionStorage.setItem(key, JSON.stringify(next))
      else sessionStorage.removeItem(key)
      setStored(true)
    } catch {
      setStored(false)
    }
  }
  const versions = [
    ...new Map(items.map((item) => [item.versionId, item])).values(),
  ]
  const requests = useQueries({
    queries: versions.map((item) => ({
      queryKey: ['paperDetails', item.paperId, item.versionId],
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        fetchPaperDetails(item.paperId, signal, item.versionId),
      staleTime: Infinity,
    })),
  })
  const byVersion = new Map(
    versions.map((item, i) => [item.versionId, requests[i]]),
  )
  const entries = items.map((item) => {
    const { paperId, versionId, title, context, passage } = item
    const query = byVersion.get(versionId)
    const details = query ? result(query) : { loading: true as const }
    return {
      id: selectionId(item),
      title,
      context,
      page: passage?.page,
      href: pageUrl({
        paperId,
        version: versionId,
        page: passage?.page,
        excerpt: passage?.excerpt,
      }),
      citation:
        'data' in details
          ? {
              data: formatCitation(
                details.data,
                passage?.page,
                passage?.quotation,
              ),
            }
          : details,
    }
  })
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
      update(items.filter((item) => selectionId(item) !== id))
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
