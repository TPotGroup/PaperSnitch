import type { getPaper, getThread, listLinks } from '@papersnitch/contracts'
import type { BrowserLink } from './result.ts'

type Thread = ReturnType<typeof getThread.response.parse>
type Passage = Thread['discussion']['passages'][number]
type Paper = {
  paperId: string
  versionId?: string | undefined
  title?: string | undefined
}
type Message = {
  paperId: string
  discussionId: string
  replyId?: string | undefined
}

export function browserLinks(origin: string) {
  function link(name: string, path: string): BrowserLink {
    return {
      type: 'resource_link',
      name,
      uri: origin + path,
      mimeType: 'text/html',
    }
  }
  function paper({ paperId, versionId, title }: Paper, page?: number) {
    const query = new URLSearchParams()
    if (versionId) query.set('version', versionId)
    if (page) query.set('page', String(page))
    const name = title ?? 'Open paper'
    return link(
      page ? name + ' · PDF page ' + String(page) : name,
      '/papers/' +
        paperId +
        (query.size ? '?' + query.toString() : '') +
        (page ? '#reader' : ''),
    )
  }
  function message({ paperId, discussionId, replyId }: Message) {
    return link(
      replyId ? 'Open reply' : 'Open discussion',
      '/papers/' +
        paperId +
        '?discussion=' +
        discussionId +
        (replyId ? '&reply=' + replyId + '#' + replyId : '#research'),
    )
  }
  function request({ requestId }: { requestId: string }) {
    return link('Open request', '/requests?request=' + requestId)
  }
  function receipt(item: { jobId: string; ref: string; paperId?: string }) {
    return [
      link('Import status for ' + item.ref, '/imports?job=' + item.jobId),
      ...(item.paperId ? [paper({ paperId: item.paperId })] : []),
    ]
  }
  function passage(item: Passage, source = item.source) {
    return paper(
      item,
      source && source.status !== 'unavailable' ? source.page : item.firstPage,
    )
  }
  function thread({ discussion, replies }: Thread) {
    const links = [message(discussion)]
    for (const entry of [discussion, ...replies]) {
      if ('replyId' in entry)
        links.push(message({ ...entry, paperId: discussion.paperId }))
      for (const item of entry.passages) links.push(passage(item))
      for (const { from, to, sources } of entry.analyses)
        links.push(passage(from, sources.from), passage(to, sources.to))
    }
    return unique(links)
  }
  function references(
    { links }: ReturnType<typeof listLinks.response.parse>,
    outgoing: boolean,
  ) {
    const results: BrowserLink[] = []
    for (const entry of links) {
      if (entry.kind === 'analysis') {
        results.push(
          passage(
            { paperId: entry.fromPaperId, ...entry.from },
            entry.sources.from,
          ),
          passage({ paperId: entry.toPaperId, ...entry.to }, entry.sources.to),
        )
      } else if (!outgoing)
        results.push(
          paper({
            paperId: entry.citingId,
            versionId: entry.citingVersion ?? undefined,
          }),
        )
      else if (entry.citedId) results.push(paper({ paperId: entry.citedId }))
    }
    return unique(results)
  }
  function document(
    item: ReturnType<typeof getPaper.response.parse>,
    pages?: number[] | 'all',
  ) {
    if (pages === 'all') return [paper(item, 1)]
    return pages?.length
      ? [...new Set(pages)].map((page) => paper(item, page))
      : [paper(item)]
  }
  function claim(paperId: string, id: string) {
    return link(
      'Trace this claim',
      '/investigations?paper=' + paperId + '&claim=' + id,
    )
  }
  function finding({
    claimId,
    findingId,
  }: {
    claimId: string
    findingId?: string
  }) {
    return link(
      'Open claim evidence',
      '/claims/' + claimId + (findingId ? '#' + findingId : ''),
    )
  }
  return {
    finding,
    claim,
    paper,
    message,
    thread,
    document,
    references,
    receipt,
    request,
  }
}

function unique(links: BrowserLink[]) {
  return [...new Map(links.map((item) => [item.uri, item])).values()]
}
