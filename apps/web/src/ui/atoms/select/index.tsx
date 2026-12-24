import type { ComponentProps } from 'react'
import { Icon } from '../icon/index.tsx'
import { Text } from '../text/index.tsx'
import styles from './select.module.css'

export function Select({
  label,
  ...props
}: ComponentProps<'select'> & { label: string }) {
  return (
    <label className={styles.field}>
      <Text variant="label">{label}</Text>
      <span className={styles.control}>
        <select {...props} />
        <span className={styles.arrow}>
          <Icon name="expand" />
        </span>
      </span>
    </label>
  )
}
