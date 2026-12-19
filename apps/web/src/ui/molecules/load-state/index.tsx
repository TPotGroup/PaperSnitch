import { Button } from '../../atoms/button/index.tsx'
import { Feedback } from '../feedback/index.tsx'
import css from './load-state.module.css'

export function LoadState({
  subject,
  onRetry,
}: {
  subject: string
  onRetry?: (() => void) | undefined
}) {
  return (
    <div className={css.state}>
      <Feedback
        state={onRetry ? 'error' : 'loading'}
        messages={{
          loading: subject + '…',
          error: 'Could not load ' + subject + '.',
        }}
      />
      {onRetry && (
        <Button variant="secondary" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  )
}
