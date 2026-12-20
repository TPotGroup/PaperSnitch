import type { Update } from '../../../follow-updates.ts'
import { targetKey, targetUrl, type Subscription } from '../../../following.ts'
import { Button } from '../../atoms/button/index.tsx'
import { Link } from '../../atoms/link/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import type { Result } from '../../data.ts'
import { LoadState } from '../../molecules/load-state/index.tsx'
import css from './following.module.css'

type Row = { item: Subscription; result: Result<Update[]> }
type Props = {
  items: Row[]
  stored: boolean
  refreshing: boolean
  onRead: (item: Subscription, seen: string[]) => void
  onRemove: (item: Subscription) => void
  onRefresh: () => void
}
const names = {
  paper: 'Paper',
  topic: 'Topic',
  claim: 'Claim',
  branch: 'Citation branch',
  citation: 'External citation',
}
function unread({ item, result }: Row) {
  return (
    'data' in result &&
    result.data.some((update) => !item.seen?.includes(update.stamp))
  )
}

export function Following({
  items,
  stored,
  refreshing,
  onRead,
  onRemove,
  onRefresh,
}: Props) {
  const count = items.filter(unread).length
  return (
    <div className={css.page}>
      <header>
        <Text variant="title">Following</Text>
        <Text>
          Saved in this browser. This page checks for updates every 30 seconds
          while open.
        </Text>
      </header>
      {!stored && (
        <Text role="alert">
          Your browser could not read or save changes. Check site storage and
          try again.
        </Text>
      )}
      {!items.length ? (
        stored && (
          <div className={css.empty}>
            <Text variant="heading">What do you want to follow?</Text>
            <Text>
              Open the <Link href="/library">library</Link> to follow a paper or
              select a topic. Open{' '}
              <Link href="/investigations">investigations</Link> to follow a
              claim or a citation branch.
            </Text>
            <Text>
              For submitted papers and questions, see{' '}
              <Link href="/requests">My requests</Link>.
            </Text>
          </div>
        )
      ) : (
        <>
          <div className={css.actions}>
            <Text variant="label" role="status">
              {items.length} followed · {count} unread
            </Text>
            <Button
              variant="secondary"
              onClick={onRefresh}
              disabled={refreshing}
            >
              {refreshing ? 'Checking…' : 'Refresh'}
            </Button>
          </div>
          <div>
            {items
              .toSorted((a, b) => Number(unread(b)) - Number(unread(a)))
              .map((row) => {
                const { item, result } = row
                const { target } = item
                const kind = target.kind
                const changed = unread(row)
                return (
                  <article key={targetKey(target)} className={css.entry}>
                    <div className={css.actions}>
                      <Text variant="label">{names[kind]}</Text>
                      {changed && (
                        <Text className={css.unread} variant="label">
                          Unread
                        </Text>
                      )}
                    </div>
                    <Text variant="heading" as="h2">
                      <Link
                        href={targetUrl(target)}
                        newTab={kind === 'citation'}
                      >
                        {target.title}
                      </Link>
                    </Text>
                    {'data' in result ? (
                      result.data.map((update) => (
                        <div key={update.stamp} className={css.update}>
                          <div className={css.actions}>
                            <Link href={update.href}>{update.label}</Link>
                            {update.date && (
                              <Text variant="caption">
                                {new Date(update.date).toLocaleString('en-GB', {
                                  dateStyle: 'medium',
                                  timeStyle: 'short',
                                })}
                              </Text>
                            )}
                          </div>
                          <Text>{update.summary}</Text>
                        </div>
                      ))
                    ) : (
                      <LoadState
                        subject="updates for this item"
                        onRetry={'retry' in result ? result.retry : undefined}
                      />
                    )}
                    <div className={css.actions}>
                      {'data' in result && changed && (
                        <Button
                          variant="secondary"
                          onClick={() => {
                            onRead(
                              item,
                              result.data.map((update) => update.stamp),
                            )
                          }}
                        >
                          Mark as read
                        </Button>
                      )}
                      {(kind === 'citation' || kind === 'branch') && (
                        <Link href={'/claims/' + target.claimId}>
                          Original claim
                        </Link>
                      )}
                      <Button
                        variant="quiet"
                        onClick={() => {
                          onRemove(item)
                        }}
                      >
                        Unfollow
                      </Button>
                    </div>
                  </article>
                )
              })}
          </div>
        </>
      )}
    </div>
  )
}
