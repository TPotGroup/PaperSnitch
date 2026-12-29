import { useState } from 'react'
import { Button } from '../../atoms/button/index.tsx'
import { Icon } from '../../atoms/icon/index.tsx'
import { Link } from '../../atoms/link/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import css from './agent-task.module.css'

export function AgentTask({
  summary,
  name,
  text,
  copy = (text) => navigator.clipboard.writeText(text),
}: {
  summary?: string
  name: string
  text: string
  copy?: (text: string) => Promise<void>
}) {
  const [open, setOpen] = useState(false)
  const [message, setMessage] = useState('')
  const actions = (
    <div className={css.controls}>
      <Button
        variant="secondary"
        onClick={() => {
          void Promise.resolve()
            .then(() => copy(text))
            .then(
              () => {
                setMessage(
                  name.charAt(0).toUpperCase() + name.slice(1) + ' copied.',
                )
              },
              () => {
                setOpen(true)
                setMessage('Select and copy the ' + name + ' below.')
              },
            )
        }}
      >
        <Icon name="copy" /> Copy {name}
      </Button>
      {message && (
        <Text role="status" variant="caption">
          {message}
        </Text>
      )}
    </div>
  )
  if (summary)
    return (
      <details className={css.task}>
        <summary>{summary}</summary>
        <Text>
          Copy this task to your <Link href="/agents">connected agent</Link>.
          Add your question and check the draft before publication.
        </Text>
        {actions}
        <Text>{text}</Text>
      </details>
    )
  return (
    <div className={css.task}>
      {actions}
      <details
        open={open}
        onToggle={(event) => {
          setOpen(event.currentTarget.open)
        }}
      >
        <summary>Read the {name}</summary>
        <Text>{text}</Text>
      </details>
    </div>
  )
}
