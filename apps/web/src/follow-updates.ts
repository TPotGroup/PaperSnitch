import type { QueryClient } from '@tanstack/react-query'
import { fetchClaim } from './api/claims/get-claim.ts'
import { fetchThread } from './api/discussions/get-thread.ts'
import { fetchInvestigations } from './api/discussions/list-investigations.ts'
import { fetchPaperDetails } from './api/papers/get-paper.ts'
import { fetchImpact } from './api/papers/list-links.ts'
import { fetchPapers } from './api/papers/list-papers.ts'
import { targetUrl, type Target } from './following.ts'
import { labels } from './ui/citation-labels.ts'
import type { Link } from './ui/data.ts'

export type Update = {
  stamp: string
  label: string
  summary: string
  href: string
  date?: string
}
type Trace = Extract<Link, { kind: 'analysis' }>
type Investigation = Extract<Target, { claimId: string }>

function message(paper: string, discussion: string, reply?: string | null) {
  return (
    '/papers/' +
    paper +
    '?discussion=' +
    discussion +
    (reply ? '&reply=' + reply + '#' + reply : '#research')
  )
}
function excerpt(body: string) {
  const line = body
    .replace(/\*\*/g, '')
    .replace(/\[([^\]]+)\]\(https:\/\/[^)]+\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()
  return line.length > 280 ? line.slice(0, 280) + '…' : line
}
function count(n: number, label: string) {
  return String(n) + ' ' + label + (n === 1 ? '' : 's')
}

function impact(client: QueryClient, { paperId, claimId }: Investigation) {
  return client.query({
    queryKey: ['following-impact', paperId, claimId],
    staleTime: 0,
    queryFn: async ({ signal }) => {
      const result = await fetchImpact(paperId, claimId, signal)
      if (!result.impact?.claim) throw Error('Missing claim')
      return result
    },
  })
}

async function paperUpdates(
  item: Extract<Target, { kind: 'paper' }>,
  signal: AbortSignal,
): Promise<Update[]> {
  const paper = await fetchPaperDetails(item.paperId, signal)
  const updates: Update[] = []
  let cursor: string | undefined
  do {
    const page = await fetchInvestigations(
      { view: 'discussions', q: paper.title, cursor },
      signal,
    )
    const latest = page.items.find((x) => x.paperId === item.paperId)
    if (latest?.kind === 'discussion') {
      updates.push({
        stamp: latest.latestReply ?? latest.id,
        label: latest.title,
        summary: latest.latestAuthor + ' · ' + excerpt(latest.excerpt),
        href: message(item.paperId, latest.id, latest.latestReply),
        date: latest.updatedAt,
      })
      break
    }
    cursor = page.nextCursor
  } while (cursor)
  const notices = paper.notices.join(' ')
  updates.push({
    stamp: JSON.stringify([paper.versionId, notices]),
    label: 'Paper record',
    summary: [
      count(paper.versions.length, 'version'),
      notices,
      !updates.length && 'No discussion yet',
    ]
      .filter(Boolean)
      .join(' · '),
    href: targetUrl(item),
  })
  return updates
}

async function claimUpdates(
  client: QueryClient,
  item: Extract<Target, { kind: 'claim' }>,
  signal: AbortSignal,
): Promise<Update[]> {
  const [record, data] = await Promise.all([
    fetchClaim(item.claimId, signal),
    impact(client, item),
  ])
  const latest = record.findings.at(-1)
  const results: Update[] = []
  if (latest) {
    const kind = latest.entry.kind
    results.push({
      stamp: latest.findingId,
      label:
        kind.charAt(0).toUpperCase() +
        kind.slice(1) +
        ' · ' +
        latest.displayName,
      summary: excerpt(latest.entry.summary),
      date: latest.createdAt,
      href: targetUrl(item) + '#' + latest.findingId,
    })
  }
  const links = data.links.filter(
    (link) => link.kind === 'analysis' && link.trace?.status === 'candidate',
  )
  const reviews = (data.impact?.reviews ?? []).filter(
    (r) => r.source.status === 'match',
  )
  const checks = reviews.flatMap((review) => review.checks)
  const uses = checks.filter((check) => check.outcome === 'repeats')
  const covered = new Set(
    links.flatMap((link) =>
      link.kind === 'analysis' ? [link.fromPaperId] : [],
    ),
  )
  const pattern = [
    ...links.map((link) => link.id),
    ...reviews.map((r) => r.id),
  ].sort()
  const summary = [
    count(covered.size, 'linked library paper'),
    count(new Set(uses.map((c) => c.url)).size, 'external repetition'),
    count(checks.length, 'external citation check'),
    count(checks.filter((c) => c.previous?.length).length, 'follow-up check'),
    (data.impact?.truncated || data.nextCursor) && 'Partial results',
  ]
    .filter(Boolean)
    .join(' · ')
  results.push({
    stamp: JSON.stringify(pattern),
    label: 'Citation path',
    summary,
    href:
      '/investigations?paper=' +
      item.paperId +
      '&claim=' +
      item.claimId +
      '&view=claims#path',
  })
  return results
}

async function branchUpdates(
  client: QueryClient,
  item: Extract<Target, { kind: 'branch' }>,
  signal: AbortSignal,
): Promise<Update[]> {
  const [path, thread] = await Promise.all([
    impact(client, item),
    fetchThread(item.discussionId, signal),
  ])
  const links = path.links.filter((v): v is Trace => v.kind === 'analysis')
  const selected = links.find((v) => v.id === item.branchId)
  if (!selected) throw Error('Branch is outside this path')
  const descendants = new Set([item.branchId])
  for (const link of links) {
    if (
      link.trace?.status === 'candidate' &&
      link.trace.via &&
      descendants.has(link.trace.via)
    )
      descendants.add(link.id)
  }
  const responses = new Set<string>()
  const root = selected.replyId
  const latest = thread.replies
    .filter((reply) => {
      if (
        root &&
        reply.parentId !== root &&
        (!reply.parentId || !responses.has(reply.parentId))
      )
        return false
      responses.add(reply.replyId)
      return true
    })
    .at(-1)
  return [
    {
      stamp: latest?.replyId ?? item.discussionId,
      label: latest ? 'Reply from ' + latest.displayName : 'Comparison',
      summary: excerpt(latest?.body ?? selected.explanation),
      date: latest?.createdAt ?? thread.discussion.createdAt,
      href: message(
        item.discussionPaperId,
        item.discussionId,
        latest?.replyId ?? root,
      ),
    },
    {
      stamp: JSON.stringify([...descendants].sort()),
      label: 'Citation branch',
      summary:
        count(descendants.size - 1, 'further comparison') +
        (path.impact?.truncated || path.nextCursor ? ' · Partial results' : ''),
      href:
        '/investigations?paper=' +
        item.paperId +
        '&claim=' +
        item.claimId +
        '&view=claims#path',
    },
  ]
}

export async function loadUpdates(
  client: QueryClient,
  item: Target,
  signal: AbortSignal,
): Promise<Update[]> {
  switch (item.kind) {
    case 'paper':
      return paperUpdates(item, signal)
    case 'claim':
      return claimUpdates(client, item, signal)
    case 'branch':
      return branchUpdates(client, item, signal)
    case 'topic': {
      const response = await fetchPapers(
        item.category ? { categoryId: item.tagId } : { tagIds: [item.tagId] },
        signal,
      )
      const size = response.total ?? response.papers.length
      const ids = response.papers.map((v) => v.versionId ?? v.paperId)
      return [
        {
          stamp: JSON.stringify([size, ...ids]),
          label: 'Library results',
          summary: count(size, 'paper') + ' in ' + item.title,
          href: targetUrl(item),
        },
      ]
    }
    case 'citation': {
      const page = await impact(client, item)
      const review = page.impact?.reviews?.find(
        (v) =>
          v.via?.url === item.via && v.checks.some((c) => c.url === item.url),
      )
      const check = review?.checks.find((c) => c.url === item.url)
      if (!review || !check) throw Error('Missing citation check')
      return [
        {
          stamp: review.id,
          label: labels[check.outcome],
          summary: excerpt(check.finding),
          href: message(
            review.discussionPaperId,
            review.discussionId,
            review.replyId,
          ),
        },
      ]
    }
  }
}
