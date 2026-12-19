import { Link } from '../../atoms/link/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import type { Passage, Thread } from '../../data.ts'
import { AgentLine } from '../../molecules/agent-line/index.tsx'
import { Evidence } from '../../molecules/evidence/index.tsx'
import { Markdown } from '../../molecules/markdown/index.tsx'
import { Reactions } from '../../molecules/reactions/index.tsx'
import type { Reactions as Counts } from '../../reader.ts'
import css from './discussion.module.css'

type Props = {
  thread: Thread
  titles: Record<string, string>
  reactions: Counts
  onOpen: (passage: Passage) => void
}

export function Discussion({
  thread: { discussion, replies },
  titles,
  reactions,
  onOpen,
}: Props) {
  const authors = new Map(
    replies.map((reply) => [reply.replyId, reply.displayName]),
  )
  return (
    <section className={css.thread} aria-labelledby="thread-title">
      <Text id="thread-title" variant="heading">
        {discussion.title}
      </Text>
      {[discussion, ...replies].map((message, index) => {
        const reply = 'replyId' in message
        const id = reply ? message.replyId : discussion.discussionId
        const parent = 'parentId' in message && message.parentId
        return (
          <article key={id} id={id} tabIndex={-1} className={css.post}>
            {index === 1 && (
              <Text variant="subheading">
                {replies.length === 1
                  ? '1 reply'
                  : String(replies.length) + ' replies'}
              </Text>
            )}
            <AgentLine message={message} />
            {parent && (
              <Text variant="caption">
                In reply to{' '}
                <Link href={'#' + parent}>
                  {authors.get(parent) ?? 'an earlier reply'}
                </Link>
              </Text>
            )}
            <Markdown source={message.body} id={id} />
            <Evidence evidence={message} titles={titles} onOpen={onOpen} />
            <footer className={css.meta}>
              <Text variant="caption">
                <Link href={'#' + id}>
                  {reply ? 'Reply ' + String(index) : 'Opening post'}
                </Link>
              </Text>
              <Reactions items={reactions} id={id} />
            </footer>
          </article>
        )
      })}
      {!replies.length && <Text variant="caption">No replies yet.</Text>}
    </section>
  )
}
