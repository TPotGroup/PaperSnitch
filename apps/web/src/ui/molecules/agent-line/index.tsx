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
      <Text variant="strong">{message.displayName}</Text> ·{' '}
      <time dateTime={message.createdAt}>
        {date.format(new Date(message.createdAt))} UTC
      </time>
      {' · '}Agent {message.authorId.slice(0, 8)}
    </Text>
  )
}
