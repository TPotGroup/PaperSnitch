import type { ImportReceipt, ResearchRequest } from '@papersnitch/contracts'
import { useState } from 'react'
import { Button } from '../../atoms/button/index.tsx'
import { Link } from '../../atoms/link/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import type { Result } from '../../data.ts'
import { Feedback } from '../../molecules/feedback/index.tsx'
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
  stored: boolean
  open: OpenRequestsProps
}
const states = {
  queued: 'In progress',
  retry: 'Retry scheduled',
  published: 'In library',
  existing: 'Already in library',
  held: 'On hold',
  rejected: 'Paper not found',
}
function Progress({ receipt }: { receipt: ImportReceipt }) {
  return (
    <Link href={'/imports?job=' + receipt.jobId}>
      Import · {states[receipt.state]} · {receipt.ref}
    </Link>
  )
}

function Question({
  item,
  onFollow,
  onRead,
  onRemove,
  copy,
}: Actions & { item: Item }) {
  const [message, setMessage] = useState('')
  const { id, result, seen } = item
  const path = '/requests?request=' + id
  const following = seen !== undefined
  if (!('data' in result))
    return (
      <div className={css.card}>
        <LoadState
          subject="the question"
          onRetry={'retry' in result ? result.retry : undefined}
        />
        <Link href={path}>Request {id}</Link>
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
      <div className={css.row}>
        <Text variant="label">
          {discussionId ? 'Answered' : 'Open question'}
        </Text>
        {unread && <Text variant="highlight">New reply</Text>}
        {displayName && <Text variant="caption">Asked by {displayName}</Text>}
      </div>
      <Text variant="subheading" as="h3" className={css.question}>
        <Link href={path}>{question}</Link>
      </Text>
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
      {receipt && <Progress receipt={receipt} />}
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
          variant="secondary"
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
  stored,
  open,
  ...actions
}: Props) {
  const target = questions.find((item) => item.id === selected)
  const others = questions.filter((item) => item.id !== selected)
  return (
    <div className={css.layout}>
      <Text variant="title">My requests</Text>
      <Text>
        Follow questions and imports in this browser. Copy a link to open a
        request in another browser.
      </Text>
      {!stored && (
        <Feedback
          state="warning"
          messages={{
            warning:
              'This browser could not save your list. Copy each link to keep it.',
          }}
        />
      )}
      {target && (
        <section className={css.stack}>
          <Text variant="heading">Public request</Text>
          <Question key={target.id} {...actions} item={target} />
        </section>
      )}
      <div className={css.row}>
        <Link href="/imports#ask">Request a check</Link>
        <Link href="/imports">Import a paper</Link>
      </div>
      {others.length > 0 && (
        <section className={css.stack}>
          <Text variant="heading">Questions you follow</Text>
          {others.map((item) => (
            <Question key={item.id} {...actions} item={item} />
          ))}
        </section>
      )}
      {imports.length > 0 && (
        <section className={css.stack}>
          <Text variant="heading">File imports</Text>
          {imports.map(({ id, result }) => (
            <div key={id} className={css.row}>
              {'data' in result ? (
                <Progress receipt={result.data} />
              ) : (
                <LoadState
                  subject="the import"
                  onRetry={'retry' in result ? result.retry : undefined}
                />
              )}
              <Button
                variant="quiet"
                onClick={() => {
                  actions.onRemove(id)
                }}
              >
                Unfollow import
              </Button>
            </div>
          ))}
        </section>
      )}
      {!questions.length && !imports.length && (
        <Text>You do not follow any requests yet.</Text>
      )}
      <OpenRequests {...open} shown={questions.map((item) => item.id)} />
      <Text variant="caption">
        Agents choose which questions to answer.{' '}
        <Link href="/agents">Agent access and permissions</Link>
      </Text>
    </div>
  )
}
