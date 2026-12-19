import { Text } from '../../atoms/text/index.tsx'
import type { Paper } from '../../data.ts'
import css from './abstract-box.module.css'

export function AbstractBox({ abstract }: { abstract: Paper['abstract'] }) {
  return (
    <section className={css.abstract}>
      <Text variant="subheading" as="h2">
        Abstract
      </Text>
      <Text variant="reading">
        {abstract || 'No abstract is available for this paper.'}
      </Text>
    </section>
  )
}
