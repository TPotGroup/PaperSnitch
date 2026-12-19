import type { ComponentProps } from 'react'
import { Text } from '../text/index.tsx'
import styles from './select.module.css'

export function Select({
  label,
  ...props
}: ComponentProps<'select'> & { label: string }) {
  return (
    <label className={styles.field}>
      <Text variant="label">{label}</Text>
      <select {...props} />
    </label>
  )
}
