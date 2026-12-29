import type { ResearchRequest } from '@papersnitch/contracts'
import {
  fromAccount,
  type AccountLocation,
} from '../../../account-navigation.ts'
import { Button } from '../../atoms/button/index.tsx'
import { Link } from '../../atoms/link/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import type { Result } from '../../data.ts'
import { LoadState } from '../../molecules/load-state/index.tsx'
import css from './open-requests.module.css'

export type OpenRequestsProps = {
  requests: Result<
    (Pick<
      ResearchRequest,
      'requestId' | 'question' | 'title' | 'ref' | 'displayName' | 'status'
    > &
      Partial<Pick<ResearchRequest, 'authorId'>>)[]
  >
  onMore?: (() => void) | undefined
  loadingMore: boolean
  forPaper?: boolean
  shown?: string[]
  account?: AccountLocation
}

export function OpenRequests({
  requests,
  onMore,
  loadingMore,
  forPaper = false,
  shown = [],
  account,
}: OpenRequestsProps) {
  const heading = account
    ? 'Public questions'
    : forPaper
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
              : account
                ? 'No questions match this filter.'
                : 'No open questions yet.'}
        </Text>
      ) : (
        <>
          {items.map((item) => (
            <div className={css.item} key={item.requestId}>
              <Link
                href={fromAccount(
                  '/requests?request=' + item.requestId,
                  account,
                )}
              >
                {item.question}
              </Link>
              <Text variant="caption">
                {[
                  forPaper || account
                    ? item.status === 'open'
                      ? 'Open'
                      : 'Answered'
                    : (item.title ?? item.ref),
                  item.authorId ? null : item.displayName,
                ]
                  .filter(Boolean)
                  .join(' · ')}
                {item.authorId && item.displayName && (
                  <>
                    {(forPaper || account || item.title || item.ref) && ' · '}
                    <Link href={'/agents/' + item.authorId}>
                      {item.displayName}
                    </Link>
                  </>
                )}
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
