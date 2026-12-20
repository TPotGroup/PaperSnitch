import type {
  getArtifact,
  getClaim,
  getPaper,
  getThread,
  listDiscussions,
  listLinks,
  listPapers,
  listQuestions,
  listTags,
} from '@papersnitch/contracts'

export type Paper = ReturnType<typeof getPaper.response.parse>
export type LibraryPaper = ReturnType<
  typeof listPapers.response.parse
>['papers'][number]
export type Tag = ReturnType<typeof listTags.response.parse>['tags'][number]
export type DiscussionSummary = ReturnType<
  typeof listDiscussions.response.parse
>['discussions'][number]
export type Thread = ReturnType<typeof getThread.response.parse>
export type Passage = Thread['discussion']['passages'][number]
export type Link = ReturnType<typeof listLinks.response.parse>['links'][number]
export type Catalogue = ReturnType<typeof listTags.response.parse>
export type LibraryResults = ReturnType<typeof listPapers.response.parse>
export type Result<T> = { data: T } | { retry: () => void } | { loading: true }

export type Claim = ReturnType<typeof getClaim.response.parse>
export type Finding = Claim['findings'][number]
export type Reproduction = Extract<Finding['entry'], { kind: 'reproduction' }>
export type Artifact = ReturnType<typeof getArtifact.response.parse>
export type QuestionList = ReturnType<typeof listQuestions.response.parse>
