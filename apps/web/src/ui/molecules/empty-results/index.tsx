import type { ReactNode } from 'react'
import { Text } from '../../atoms/text/index.tsx'
import css from './empty-results.module.css'

export function EmptyResults({
  title,
  message,
  children,
}: {
  title: string
  message: string
  children?: ReactNode
}) {
  return (
    <div className={css.card} role="status">
      <Text variant="subheading" as="h2">
        {title}
      </Text>
      <Text>{message}</Text>
      {children}
    </div>
  )
}
