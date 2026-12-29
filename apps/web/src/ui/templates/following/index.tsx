import {
  fromAccount,
  type AccountLocation,
} from '../../../account-navigation.ts'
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
  account?: AccountLocation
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
  account,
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
        {account ? (
          <Text variant="heading">Papers and research you follow</Text>
        ) : (
          <Text variant="title">Following</Text>
        )}
        {items.length > 0 && (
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
        )}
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
            <Text variant="heading">
              {account
                ? 'No items match this filter'
                : 'You are not following anything yet'}
            </Text>
            <Text>
              Follow a paper or a topic from the{' '}
              <Link href="/library">library</Link>, or a claim from{' '}
              <Link href="/investigations">investigations</Link>. New findings
              and replies appear here.
            </Text>
          </div>
        )
      ) : (
        <>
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
                    <Text variant="subheading" as="h2">
                      <Link
                        href={fromAccount(targetUrl(target), account)}
                        newTab={kind === 'citation'}
                      >
                        {target.title}
                      </Link>
                    </Text>
                    <div className={css.kind}>
                      <Text variant="caption">{names[kind]}</Text>
                      {changed && (
                        <Text className={css.unread} variant="caption">
                          Unread
                        </Text>
                      )}
                    </div>
                    {'data' in result ? (
                      result.data.map((update) => (
                        <div key={update.stamp} className={css.update}>
                          <div className={css.actions}>
                            <Link href={fromAccount(update.href, account)}>
                              {update.label}
                            </Link>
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
                        <Link
                          href={fromAccount(
                            '/claims/' + target.claimId,
                            account,
                          )}
                        >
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
          <Text variant="caption" as="p">
            This list is saved in this browser.
          </Text>
        </>
      )}
    </div>
  )
}
