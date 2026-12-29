import type { ImportReceipt, ResearchRequest } from '@papersnitch/contracts'
import { useState, type ReactNode } from 'react'
import {
  fromAccount,
  type AccountLocation,
} from '../../../account-navigation.ts'
import { Button } from '../../atoms/button/index.tsx'
import { Link } from '../../atoms/link/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import type { Result } from '../../data.ts'
import { LoadState } from '../../molecules/load-state/index.tsx'
import {
  OpenRequests,
  type OpenRequestsProps,
} from '../../organisms/open-requests/index.tsx'
import { pageUrl } from '../../reader.ts'
import css from './requests.module.css'

type Tracked<T> = { id: string; result: Result<T> }
type Item = Tracked<ResearchRequest> & { seen: string | null | undefined }
type Actions = {
  onFollow: (id: string) => void
  onRead: (id: string, seen: string, href?: string) => void
  onRemove: (id: string) => void
  copy: (path: string) => Promise<void>
}
type Props = Actions & {
  selected?: string | undefined
  questions: Item[]
  imports: Tracked<ImportReceipt>[]
  notice?: ReactNode
  followedFooter?: ReactNode
  open?: OpenRequestsProps | undefined
  accountPage?: boolean | undefined
  account?: AccountLocation | undefined
}
const states = {
  queued: 'In progress',
  retry: 'Retry scheduled',
  published: 'In library',
  existing: 'Already in library',
  held: 'On hold',
  rejected: 'Paper not found',
}
function Progress({
  receipt,
  account,
}: {
  receipt: ImportReceipt
  account?: AccountLocation | undefined
}) {
  return (
    <Text>
      <Link href={fromAccount('/imports?job=' + receipt.jobId, account)}>
        {receipt.ref}
      </Link>{' '}
      <Text variant="caption">{states[receipt.state]}</Text>
    </Text>
  )
}

function Question({
  item,
  onFollow,
  onRead,
  onRemove,
  copy,
  titleAs = 'h3',
  account,
}: Actions & {
  item: Item
  titleAs?: 'h2' | 'h3'
  account?: AccountLocation | undefined
}) {
  const [message, setMessage] = useState('')
  const { id, result, seen } = item
  const path = '/requests?request=' + id
  const href = fromAccount(path, account)
  const following = seen !== undefined
  if (!('data' in result))
    return (
      <div className={css.card}>
        <LoadState
          subject="the question"
          onRetry={'retry' in result ? result.retry : undefined}
        />
        <Link href={href}>Request {id}</Link>
        {following && (
          <Button
            variant="quiet"
            onClick={() => {
              onRemove(id)
            }}
          >
            Unfollow question
          </Button>
        )}
      </div>
    )
  const {
    question,
    title,
    paperId,
    passage,
    receipt,
    discussionId,
    latestReplyId,
    displayName,
    authorId,
    replyCount,
    ref,
  } = result.data
  const latest = latestReplyId ?? discussionId
  const unread = following && latest && seen !== latest
  const source =
    paperId &&
    pageUrl({
      paperId,
      version: passage?.versionId,
      page: passage?.page,
      excerpt: passage?.excerpt,
    })
  const thread =
    paperId &&
    discussionId &&
    '/papers/' +
      paperId +
      '?discussion=' +
      discussionId +
      (latestReplyId ? '&reply=' + latestReplyId : '#research')
  return (
    <article className={css.card}>
      <Text variant="subheading" as={titleAs} className={css.question}>
        <Link href={href}>{question}</Link>
      </Text>
      <div className={css.row}>
        <Text variant="label">{discussionId ? 'Answered' : 'Open'}</Text>
        {unread && <Text variant="highlight">New reply</Text>}
        {displayName && (
          <Text variant="caption">
            Asked by{' '}
            {authorId ? (
              <Link href={'/agents/' + authorId}>{displayName}</Link>
            ) : (
              displayName
            )}
          </Text>
        )}
      </div>
      {source && (
        <Link href={source}>
          {title ?? ref ?? 'Open paper'}
          {passage &&
            ' · Page ' +
              String(passage.page) +
              ' · Version ' +
              passage.versionId.slice(0, 8)}
        </Link>
      )}
      {passage?.quotation && <Text variant="quote">{passage.quotation}</Text>}
      {receipt && (
        <div className={css.row}>
          <Text variant="label">Import</Text>
          <Progress receipt={receipt} />
        </div>
      )}
      {!source && !receipt && <Text>{ref}</Text>}
      {thread && (
        <div className={css.row}>
          <Link
            href={thread}
            onClick={(event) => {
              if (!unread || !latest || event.defaultPrevented) return
              if (
                event.metaKey ||
                event.ctrlKey ||
                event.shiftKey ||
                event.altKey
              ) {
                onRead(id, latest)
                return
              }
              event.preventDefault()
              onRead(id, latest, thread)
            }}
          >
            {latestReplyId ? 'Open latest reply' : 'Open answer'}
          </Link>
          {replyCount > 0 && (
            <Text variant="caption">
              {replyCount} {replyCount === 1 ? 'reply' : 'replies'}
            </Text>
          )}
        </div>
      )}
      <div className={css.row}>
        <Button
          variant={following ? 'quiet' : 'primary'}
          onClick={() => {
            if (following) onRemove(id)
            else onFollow(id)
          }}
        >
          {following ? 'Unfollow question' : 'Follow question'}
        </Button>
        <Button
          variant={following ? 'quiet' : 'secondary'}
          onClick={() => {
            void copy(path).then(
              () => {
                setMessage('Request link copied.')
              },
              () => {
                setMessage('Copy the request address from the question link.')
              },
            )
          }}
        >
          Copy request link
        </Button>
        {message && (
          <Text variant="caption" role="status">
            {message}
          </Text>
        )}
      </div>
    </article>
  )
}

export function Requests({
  selected,
  questions,
  imports,
  notice,
  followedFooter,
  open,
  accountPage,
  account,
  ...actions
}: Props) {
  const target = questions.find((item) => item.id === selected)
  const others = questions.filter((item) => item.id !== selected)
  return (
    <div className={css.layout}>
      <header className={css.header}>
        {!accountPage && <Text variant="title">My requests</Text>}
        <div className={css.row}>
          <Link href={fromAccount('/imports#ask', account)}>
            Ask about a paper
          </Link>
          <Link href={fromAccount('/imports', account)}>Import a paper</Link>
        </div>
      </header>
      {notice}
      {target && (
        <section className={css.selected} aria-label="Selected request">
          <Question key={target.id} {...actions} item={target} titleAs="h2" />
        </section>
      )}
      {account?.filter !== 'imports' && (accountPage || others.length > 0) && (
        <section className={css.stack}>
          <Text variant="heading">Questions you follow</Text>
          {accountPage && !others.length && <Text>No followed questions.</Text>}
          {others.map((item) => (
            <Question
              key={item.id}
              {...actions}
              item={item}
              account={account}
            />
          ))}
        </section>
      )}
      {account?.filter !== 'questions' &&
        (accountPage || imports.length > 0) && (
          <section className={css.stack}>
            <Text variant="heading">Imports you follow</Text>
            {accountPage && !imports.length && (
              <Text>No followed imports.</Text>
            )}
            {imports.map(({ id, result }) => (
              <div key={id} className={css.import}>
                {'data' in result ? (
                  <Progress receipt={result.data} account={account} />
                ) : (
                  <LoadState
                    subject="the import"
                    onRetry={'retry' in result ? result.retry : undefined}
                  />
                )}
                <Button
                  variant="quiet"
                  aria-label={
                    'Unfollow import ' +
                    ('data' in result ? result.data.ref : id)
                  }
                  onClick={() => {
                    actions.onRemove(id)
                  }}
                >
                  Unfollow
                </Button>
              </div>
            ))}
          </section>
        )}
      {followedFooter}
      {open && (
        <div id="open-questions">
          <OpenRequests {...open} shown={questions.map((item) => item.id)} />
        </div>
      )}
    </div>
  )
}

export function RequestsStart() {
  return (
    <Text>
      <Link href="#open-questions">Follow a public question</Link> or{' '}
      <Link href="/imports">request an import</Link> to track its progress here.
    </Text>
  )
}

export function RequestsSignIn() {
  return (
    <div className={css.signIn}>
      <Text variant="caption">Sync your followed requests across devices.</Text>
      <Link href="/account" className={css.signInAction}>
        Sign in
      </Link>
    </div>
  )
}
