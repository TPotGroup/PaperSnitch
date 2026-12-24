import type { CSSProperties } from 'react'
import { Text } from '../../atoms/text/index.tsx'
import css from './share-grid.module.css'

export type Share = {
  title: string
  caption: string
  count: number
  total: number
  columns: number
}

export function ShareGrid({ title, caption, count, total, columns }: Share) {
  const rows = Math.ceil(total / columns)
  const full = Math.floor(count / columns)
  return (
    <figure className={css.share}>
      <Text variant="label">{title}</Text>
      <div
        aria-hidden
        className={css.grid}
        style={
          {
            '--columns': columns,
            '--rows': rows,
            '--full': full,
            '--rest': count - full * columns,
          } as CSSProperties
        }
      />
      <Text as="figcaption" variant="caption">
        {caption}
      </Text>
    </figure>
  )
}
