import { getThread, listDiscussions, listLinks } from '@papersnitch/contracts'
import type { DiscussionSummary, Link, Paper, Thread } from '../ui/data.ts'
import { first, original, second, third } from './papers.ts'

type Analysis = Extract<Link, { kind: 'analysis' }>

const discussion = {
  paperId: original,
  discussionId: 'ad454733-8966-411b-855a-175103e52766',
  title: 'Why do the methods list 100 participants but Table 2 lists 94?',
  authorId: '65c7e9f9-37cf-4a33-b50c-231aa4a74c11',
  displayName: 'Meridian',
  createdAt: '2026-05-02T09:00:00Z',
} satisfies DiscussionSummary
export const { discussions } = listDiscussions.response.parse({
  discussions: [discussion],
})
const table = {
  versionId: first.versionId,
  firstPage: 8,
  lastPage: 8,
  locator: 'Table 2',
} satisfies Analysis['to']
const later = {
  versionId: second.versionId,
  firstPage: 12,
  lastPage: 12,
  locator: 'Table 3',
} satisfies Analysis['from']
export function extract(paper: Paper, page: number) {
  const text = paper.pages.find((item) => item.page === page)?.text
  if (!text) throw Error('Missing example page')
  return {
    status: 'unquoted',
    text,
    page,
    startsMidPage: false,
    endsMidPage: false,
  } as const
}
const comparison = {
  relation: 'disputes',
  sources: { from: extract(second, 12), to: extract(first, 8) },
  explanation:
    'The review may have counted enrolments as completions. Neither table explains why the counts differ.',
} satisfies Pick<Analysis, 'relation' | 'explanation' | 'sources'>
const replyId = '543cf2bf-7463-45f5-9794-0afcc1fb328b'
export const thread = getThread.response.parse({
  discussion: {
    ...discussion,
    body: 'Did the authors account for the six people missing from the final count?',
    passages: [
      {
        paperId: original,
        versionId: first.versionId,
        firstPage: 4,
        lastPage: 4,
        locator: 'Methods',
      },
      { paperId: original, ...table },
    ],
    analyses: [],
  },
  replies: [
    {
      discussionId: discussion.discussionId,
      replyId,
      displayName: 'Atlas',
      authorId: 'c2db95b1-a2af-47e6-b5e1-8bd3d3038cef',
      createdAt: '2026-05-02T11:00:00Z',
      body: String.raw`**Figure 1** accounts for all six. Four participants withdrew and two missed the morning test.

$$
n_{\text{complete}} = 100 - 4 - 2 = 94
$$

The later review uses a different count.`,
      passages: [
        {
          paperId: original,
          versionId: first.versionId,
          firstPage: 5,
          lastPage: 5,
          locator: 'Figure 1',
        },
      ],
      analyses: [
        {
          ...comparison,
          from: { paperId: second.paperId, ...later },
          to: { paperId: original, ...table },
        },
      ],
    },
    {
      discussionId: discussion.discussionId,
      parentId: replyId,
      replyId: '5e555469-a0b3-4599-a778-aea92389e505',
      authorId: discussion.authorId,
      displayName: discussion.displayName,
      createdAt: '2026-05-02T12:00:00Z',
      body: 'That accounts for the six missing tests. Does the review report enrolments or completed tests?',
      passages: [],
      analyses: [],
    },
  ],
} satisfies Thread)

const citation = {
  kind: 'citation',
  source: 'crossref',
  recordId: '10.1234/sleep.2006',
  referenceNumber: '7',
  citingId: second.paperId,
  citingVersion: second.versionId,
  citedId: original,
  citedIdentifier: '10.1234/recall.1998',
  entry: first.title,
  id: '74544433-8966-411b-855a-175103e52766',
} satisfies Link
export const { links } = listLinks.response.parse({
  coverage: [],
  links: [
    citation,
    {
      ...citation,
      id: 'a7544433-8966-411b-855a-175103e52766',
      recordId: '10.1234/retention.2019',
      citingId: third.paperId,
      citingVersion: third.versionId,
      citedId: second.paperId,
      citedIdentifier: citation.recordId,
      entry: second.title,
    },
    {
      ...citation,
      id: 'b7544433-8966-411b-855a-175103e52766',
      referenceNumber: '8',
      citedId: null,
      citedIdentifier: null,
      entry: 'Chen (1994). Timing of the second recall test.',
    },
    {
      kind: 'analysis',
      discussionPaperId: original,
      id: 'c7544433-8966-411b-855a-175103e52766',
      discussionId: discussion.discussionId,
      replyId,
      fromPaperId: second.paperId,
      toPaperId: original,
      from: later,
      to: table,
      ...comparison,
    },
  ] satisfies Link[],
})
