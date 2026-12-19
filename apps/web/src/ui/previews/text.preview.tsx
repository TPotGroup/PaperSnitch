import type { ReactNode } from 'react'
import { first } from '../../mocks/papers.ts'
import { Text, type TextVariant } from '../atoms/text/index.tsx'

export const examples = {
  title: first.title,
  heading: 'What changed after sleep?',
  subheading: 'Morning recall',
  body: first.abstract,
  reading: first.abstract,
  label: 'Paper title',
  caption: 'Journal of Memory Research · 1998',
  quote: 'Each participant studied the same 30 word pairs.',
  citation: 'Ellis and Vale (1998)',
  code: '10.1234/recall.1998',
  strong: '94 completed tests',
  emphasis: 'Six participants did not finish.',
  highlight: 'Morning test',
  deleted: '100 completed tests',
  subscript: '2',
  superscript: '2',
} satisfies Record<TextVariant, ReactNode>

export function TextSample({ variant }: { variant: TextVariant }) {
  const sample = <Text variant={variant}>{examples[variant]}</Text>
  if (variant === 'subscript') return <Text>CO{sample}</Text>
  if (variant === 'superscript') return <Text>R{sample} = 0.84</Text>
  return sample
}
