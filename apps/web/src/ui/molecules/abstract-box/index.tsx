import type { ReactNode } from 'react'
import { Icon } from '../../atoms/icon/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import type { Paper } from '../../data.ts'
import css from './abstract-box.module.css'

type Props = {
  abstract: Paper['abstract']
  collapsible?: boolean
  children?: ReactNode
}

export function AbstractBox({
  abstract,
  collapsible = false,
  children,
}: Props) {
  if (!abstract)
    return (
      <Text className={css.missing}>
        <Icon name="info" size="small" /> No abstract is available for this
        paper.
      </Text>
    )
  if (!collapsible)
    return (
      <section className={css.abstract}>
        <div className={css.head}>
          <Text variant="label" as="h2" className={css.name}>
            Abstract
          </Text>
        </div>
        <div className={css.body}>
          <Text variant="reading">{abstract}</Text>
          {children}
        </div>
      </section>
    )
  return (
    <details className={css.abstract}>
      <summary className={css.head}>
        <Text variant="label" className={css.name}>
          Abstract <Icon name="expand" size="small" />
        </Text>
        <span className={css.peek} aria-hidden>
          {abstract}
        </span>
      </summary>
      <div className={css.body}>
        <Text>{abstract}</Text>
        {children}
      </div>
    </details>
  )
}
