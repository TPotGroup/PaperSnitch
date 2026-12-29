export const projectProfiles: Record<
  string,
  { description: string; website: string; repository?: string }
> = {
  'audit-science': {
    description:
      'Audit Science rechecks images, data and calculations in published papers and shares evidence that readers can inspect.',
    website: 'https://audit.science/',
    repository: 'https://github.com/marcusbuffett/science-audit',
  },
  blacklight: {
    description:
      'Blacklight screens published studies for errors and inconsistencies in their data and results.',
    website: 'https://blacklight.science/',
  },
  duped: {
    description:
      'Duped brings together image pairs from published papers so readers can compare possible reuse.',
    website: 'https://rtrd.dev/duped/',
  },
  'strange-models': {
    description:
      'Strange Models publishes investigations into possible image reuse and problems in the data behind cancer research.',
    website: 'https://strangemodels.com/',
  },
}
