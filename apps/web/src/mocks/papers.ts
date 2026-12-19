import { getPaper, listPapers, listTags } from '@papersnitch/contracts'
import type { LibraryPaper, Paper } from '../ui/data.ts'

export const original = 'f45eccdc-68f9-43bc-a482-390fca748be1'
export const review = '152618da-9600-4aa4-8b39-8dc1c727a830'
export const analysis = '93f67889-5744-43e1-8250-15e72d3e3f3c'

export const { categories, tags } = listTags.response.parse({
  categories: [
    {
      id: 'neuroscience',
      label: 'Neuroscience',
      emoji: '🧠',
      color: '#6D28D9',
    },
    { id: 'psychology', label: 'Psychology', emoji: '💭', color: '#1D4ED8' },
  ],
  tags: [
    {
      id: 'memory',
      group: 'topic',
      categoryId: 'neuroscience',
      label: 'Memory',
      emoji: '🧠',
      color: '#6D28D9',
    },
    {
      id: 'cognition',
      group: 'topic',
      categoryId: 'psychology',
      label: 'Cognition',
      emoji: '💭',
      color: '#1D4ED8',
    },
    {
      id: 'review',
      group: 'design',
      categoryId: null,
      label: 'Review',
      emoji: '📚',
      color: '#6B3886',
    },
  ],
} satisfies ReturnType<typeof listTags.response.parse>)

const study = {
  paperId: original,
  title: 'Delayed recall after a night of sleep',
  authors: ['Mira Ellis', 'Theo Vale'],
  year: 1998,
  tagIds: ['memory', 'cognition'],
} satisfies LibraryPaper
const survey = {
  paperId: review,
  title: 'Sleep and memory retention in adults',
  authors: ['Ruth Lane'],
  year: 2006,
  tagIds: ['memory', 'review'],
} satisfies LibraryPaper
const followUp = {
  paperId: analysis,
  title: 'Estimating retention across sleep studies',
  authors: ['Eva Reed', 'Owen Li'],
  year: 2019,
  tagIds: ['cognition', 'review'],
} satisfies LibraryPaper
export const { papers } = listPapers.response.parse({
  papers: [followUp, survey, study],
})

const originalVersion = '0336ddc4-d86c-4f3f-9d60-21fe57913e14'
const revisedVersion = 'b27e69ba-7e2a-4d02-99e9-7dc2644b1c42'

function documentFor(
  { paperId, title, authors, year, tagIds }: LibraryPaper,
  versionId: string,
  abstract: string,
  pageCount: number,
  extracts: Record<number, string>,
) {
  const published = year ? String(year) + '-04-10' : null
  const ids =
    paperId === original ? [revisedVersion, originalVersion] : [versionId]
  return getPaper.response.parse({
    versions: ids.map((versionId) => ({
      versionId,
      published,
      sha256: versionId.replaceAll('-', '').repeat(2),
    })),
    tagIds,
    identifiers: [
      {
        scheme: 'doi',
        value:
          paperId === original
            ? '10.1234/recall.1998'
            : paperId === review
              ? '10.1234/sleep.2006'
              : '10.1234/retention.2019',
      },
    ],
    paperId,
    title,
    authors,
    versionId,
    abstract,
    pageCount,
    journal: 'Journal of Memory Research',
    published,
    pdfUrl: `https://example.org/${versionId}.pdf`,
    licenceUrl: 'https://creativecommons.org/licenses/by/4.0/',
    attribution: authors.join(', '),
    notices: [],
    pages: Object.entries({ 1: abstract, ...extracts }).map(([page, text]) => ({
      page: Number(page),
      text,
    })),
  } satisfies Paper)
}

const abstract =
  'We measured recall before and after sleep. Participants learned a list of word pairs in the evening and completed a second test the next morning.'
export const first = documentFor(study, originalVersion, abstract, 8, {
  4: 'Methods — We enrolled 100 adults for the evening test. Each participant studied the same 30 word pairs.',
  5: 'Figure 1. Participant flow — Four participants withdrew and two missed the morning test.',
  8: 'Table 2. Morning test — Of 100 participants, 94 completed the study. The mean score was 21 of 30 pairs.',
})
export const revised = documentFor(study, revisedVersion, abstract, 9, {
  8: 'Correction — The updated table appears on page 9. The number of completed tests remains unchanged.',
  9: 'Table 2. Morning test — 94 participants completed both tests.',
})
export const second = documentFor(
  survey,
  '4ff21712-e509-4c46-8290-7d7dd481d0b9',
  'We compare overnight retention across twelve studies of adult learners.',
  12,
  { 12: 'Table 3. Completed tests — Ellis and Vale report 100 completions.' },
)
export const third = documentFor(
  followUp,
  'd077cc3d-3fd3-4367-802c-0e32c31b8e77',
  'We estimate the proportion of participants who recalled at least 20 pairs.',
  6,
  {
    4: 'We used 100 completed tests as the denominator for the Ellis and Vale study, following Lane.',
  },
)
export const documents = [first, revised, second, third]
