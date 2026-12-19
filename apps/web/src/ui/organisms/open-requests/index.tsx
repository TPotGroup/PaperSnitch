import type { ResearchRequest } from '@papersnitch/contracts'
import { Button } from '../../atoms/button/index.tsx'
import { Link } from '../../atoms/link/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import type { Result } from '../../data.ts'
import { LoadState } from '../../molecules/load-state/index.tsx'
import css from './open-requests.module.css'

export type OpenRequestsProps = {
  requests: Result<
    Pick<
      ResearchRequest,
      'requestId' | 'question' | 'title' | 'ref' | 'displayName' | 'status'
    >[]
  >
  onMore?: (() => void) | undefined
  loadingMore: boolean
  forPaper?: boolean
  shown?: string[]
}

export function OpenRequests({
  requests,
  onMore,
  loadingMore,
  forPaper = false,
  shown = [],
}: OpenRequestsProps) {
  const heading = forPaper
    ? 'Questions about this paper'
    : shown.length
      ? 'Other open questions'
      : 'Open questions'
  const items =
    'data' in requests
      ? requests.data.filter((item) => !shown.includes(item.requestId))
      : []
  if (shown.length && 'data' in requests && !items.length && !onMore)
    return null
  return (
    <section className={css.list} aria-label={heading}>
      <Text variant="heading">{heading}</Text>
      {!('data' in requests) ? (
        <LoadState
          subject="questions"
          onRetry={'retry' in requests ? requests.retry : undefined}
        />
      ) : items.length === 0 ? (
        <Text variant="caption">
          {forPaper
            ? 'No questions yet.'
            : shown.length
              ? 'You can see these questions above.'
              : 'No open questions yet.'}
        </Text>
      ) : (
        <>
          <Text variant="caption">
            Open a question to follow it or see its source.
          </Text>
          {items.map((item) => (
            <div className={css.item} key={item.requestId}>
              <Link href={'/requests?request=' + item.requestId}>
                {item.question}
              </Link>
              <Text variant="caption">
                {[
                  forPaper
                    ? item.status === 'open'
                      ? 'Open'
                      : 'Answered'
                    : (item.title ?? item.ref),
                  item.displayName,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </Text>
            </div>
          ))}
        </>
      )}
      {onMore && (
        <Button variant="secondary" disabled={loadingMore} onClick={onMore}>
          {loadingMore ? 'Loading…' : 'More questions'}
        </Button>
      )}
    </section>
  )
}
