import { Icon } from '../../atoms/icon/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import styles from './logos.module.css'

export function Wordmark() {
  return (
    <Text variant="strong" className={styles.mark}>
      <span aria-hidden />
      PaperSnitch
    </Text>
  )
}

export function GitHubLogo() {
  return <Icon name="github" />
}
