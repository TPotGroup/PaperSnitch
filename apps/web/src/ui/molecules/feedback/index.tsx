import { Icon } from '../../atoms/icon/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import styles from './feedback.module.css'

const states = ['hint', 'loading', 'warning', 'error', 'success'] as const
const labels = {
  hint: '',
  success: '',
  loading: 'Loading',
  warning: 'Warning',
  error: '',
}

type State = keyof typeof labels
export type FeedbackProps = {
  state: State
  messages: Partial<Record<State, string>>
  id?: string
}

export function Feedback({ state, messages, id }: FeedbackProps) {
  return (
    <div className={styles.stack}>
      {states.map((key) => {
        const message = messages[key]
        if (!message) return null
        const active = key === state
        const role = state === 'error' ? 'alert' : 'status'
        return (
          <Text
            key={key}
            id={active ? id : undefined}
            variant="caption"
            className={styles[key]}
            aria-hidden={!active}
            role={active && state !== 'hint' ? role : undefined}
          >
            {key === 'success' && <Icon name="check" />}
            {key === 'error' && <Icon name="error" />}
            {labels[key] && <Text variant="strong">{labels[key]} </Text>}
            {message}
          </Text>
        )
      })}
    </div>
  )
}
