import type { paperSourceId } from '@papersnitch/contracts'

export const paperSources = {
  pmc: {
    name: 'PubMed Central',
    url: 'https://pmc.ncbi.nlm.nih.gov/',
    description: 'Search papers indexed from the PubMed Central archive.',
  },
  crossref: {
    name: 'Crossref',
    url: 'https://www.crossref.org/',
    description: 'Search papers with citation metadata from Crossref.',
  },
} satisfies Record<
  ReturnType<typeof paperSourceId.parse>,
  { name: string; url: string; description: string }
>
