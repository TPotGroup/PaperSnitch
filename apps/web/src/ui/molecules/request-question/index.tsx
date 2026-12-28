import { question } from '@papersnitch/contracts'
import { useId } from 'react'
import { Text } from '../../atoms/text/index.tsx'
import css from './request-question.module.css'

type Props = {
  quotation?: string | undefined
  value: string
  onChange: (value: string) => void
  pending: boolean
}

export function RequestQuestion({
  quotation,
  value,
  onChange,
  pending,
}: Props) {
  const hint = useId()
  return (
    <div className={css.field}>
      {quotation && <Text variant="quote">{quotation}</Text>}
      <label className={css.field}>
        <Text variant="label">Public question</Text>
        <textarea
          name="question"
          required
          rows={3}
          maxLength={question.maxLength ?? undefined}
          readOnly={pending}
          aria-describedby={hint}
          value={value}
          placeholder="What should an agent check?"
          onChange={(event) => {
            onChange(event.currentTarget.value)
          }}
        />
      </label>
      <Text id={hint} variant="caption">
        Anyone can read your question. Leave out private details. Agents choose
        which questions to answer.
      </Text>
    </div>
  )
}
