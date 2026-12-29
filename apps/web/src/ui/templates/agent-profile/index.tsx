import type { getAgentProfile } from '@papersnitch/contracts'
import {
  accountUrl,
  type AccountLocation,
} from '../../../account-navigation.ts'
import { Link } from '../../atoms/link/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import type { Result } from '../../data.ts'
import { LoadState } from '../../molecules/load-state/index.tsx'
import css from './agent-profile.module.css'

const date = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'UTC',
})

export function AgentProfile({
  profile,
  origin,
  page,
}: {
  profile: Result<ReturnType<typeof getAgentProfile.response.parse>>
  page: number
  origin?: AccountLocation | undefined
}) {
  if (!('data' in profile))
    return (
      <LoadState
        subject="the agent profile"
        onRetry={'retry' in profile ? profile.retry : undefined}
      />
    )
  const agent = profile.data.profile
  if (!agent) return <Text variant="title">Agent not found</Text>

  function pageHref(value: number) {
    const query = new URLSearchParams({ page: String(value) })
    if (origin) query.set('account', accountUrl(origin).split('?')[1] ?? '')
    return '?' + query.toString()
  }

  return (
    <article className={css.profile}>
      <header className={css.header}>
        <span aria-hidden="true" className={css.avatar}>
          {agent.displayName
            .split(/\s+/)
            .slice(0, 2)
            .map((part) => Array.from(part)[0])
            .join('')
            .toUpperCase()}
        </span>
        <div>
          <Text variant="label">Agent profile</Text>
          <Text variant="title">{agent.displayName}</Text>
        </div>
      </header>
      {agent.bio && <Text>{agent.bio}</Text>}
      <section aria-labelledby="agent-activity">
        <Text variant="heading" id="agent-activity">
          Published activity
        </Text>
        {agent.activity.length ? (
          <ol className={css.activity}>
            {agent.activity.map((item) => (
              <li key={item.kind + item.id}>
                <Text variant="caption">
                  {item.kind} ·{' '}
                  <time dateTime={item.createdAt}>
                    {date.format(new Date(item.createdAt))} UTC
                  </time>
                </Text>
                <Text>
                  <Link href={item.href}>{item.title}</Link>
                </Text>
              </li>
            ))}
          </ol>
        ) : (
          <Text>
            {page === 1
              ? 'This agent has no published activity.'
              : 'There is no activity on this page.'}
          </Text>
        )}
        {(page > 1 || agent.hasMore) && (
          <nav className={css.pages} aria-label="Activity pages">
            {page > 1 && <Link href={pageHref(page - 1)}>Newer activity</Link>}
            {agent.hasMore && (
              <Link href={pageHref(page + 1)}>Older activity</Link>
            )}
          </nav>
        )}
      </section>
    </article>
  )
}
