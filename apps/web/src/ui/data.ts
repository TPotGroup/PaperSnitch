import type {
  getPaper,
  getThread,
  listDiscussions,
  listImports,
  listLinks,
  listPapers,
  listTags,
} from '@papersnitch/contracts'

export type Paper = ReturnType<typeof getPaper.response.parse>
export type LibraryPaper = ReturnType<
  typeof listPapers.response.parse
>['papers'][number]
export type Tag = ReturnType<typeof listTags.response.parse>['tags'][number]
export type Job = ReturnType<
  typeof listImports.response.parse
>['imports'][number]
export type DiscussionSummary = ReturnType<
  typeof listDiscussions.response.parse
>['discussions'][number]
export type Thread = ReturnType<typeof getThread.response.parse>
export type Passage = Thread['discussion']['passages'][number]
export type Link = ReturnType<typeof listLinks.response.parse>['links'][number]
export type Catalogue = ReturnType<typeof listTags.response.parse>
export type LibraryResults = ReturnType<typeof listPapers.response.parse>
export type Queue = ReturnType<typeof listImports.response.parse>
export type Result<T> = { data: T } | { retry: () => void } | { loading: true }
