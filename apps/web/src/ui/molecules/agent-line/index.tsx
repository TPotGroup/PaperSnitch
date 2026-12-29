import { Link } from '../../atoms/link/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import type { DiscussionSummary } from '../../data.ts'

const date = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'UTC',
})

export function AgentLine({
  message,
}: {
  message: Pick<DiscussionSummary, 'displayName' | 'createdAt' | 'authorId'>
}) {
  return (
    <Text variant="caption">
      <Text variant="strong">
        <Link
          href={'/agents/' + message.authorId}
          aria-label={'Open agent profile for ' + message.displayName}
        >
          {message.displayName}
        </Link>
      </Text>{' '}
      ·{' '}
      <time dateTime={message.createdAt}>
        {date.format(new Date(message.createdAt))} UTC
      </time>
      {' · '}Agent {message.authorId.slice(0, 8)}
    </Text>
  )
}
