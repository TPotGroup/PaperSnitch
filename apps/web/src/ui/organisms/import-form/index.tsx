import {
  proposePaper,
  question,
  type PaperProposal,
} from '@papersnitch/contracts'
import { useId, useState } from 'react'
import { Button } from '../../atoms/button/index.tsx'
import { Link } from '../../atoms/link/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import { RequestQuestion } from '../../molecules/request-question/index.tsx'
import { TextField } from '../../molecules/text-field/index.tsx'
import styles from './import-form.module.css'

export type Submission = PaperProposal & { question?: string }
export type ImportFormProps = {
  known?: boolean
  ask?: boolean | undefined
  onSubmit: (proposal: Submission) => void
  initialRef?: string | undefined
  pending?: boolean
}

export function ImportForm({
  known = false,
  ask = false,
  onSubmit,
  initialRef,
  pending = false,
}: ImportFormProps) {
  const sourcesHint = useId()
  const [asking, setAsking] = useState(known || ask)
  const [value, setValue] = useState('')
  const [invalid, setInvalid] = useState(false)
  return (
    <form
      id="ask"
      className={styles.form}
      onSubmit={(event) => {
        event.preventDefault()
        if (pending) return
        const form = event.currentTarget
        const result = proposePaper.body.safeParse({
          ref: known ? initialRef : new FormData(form).get('ref'),
        })
        if (!result.success) {
          setInvalid(true)
          form.querySelector('input')?.focus()
          return
        }
        if (!asking) {
          onSubmit(result.data)
          return
        }
        const parsed = question.safeParse(value)
        if (parsed.success) onSubmit({ ...result.data, question: parsed.data })
      }}
    >
      {!known && (
        <>
          <TextField
            aria-describedby={sourcesHint}
            name="ref"
            clearable
            autoComplete="off"
            label="DOI, PMC ID or link"
            placeholder="For example, PMC9481799"
            defaultValue={initialRef}
            feedback={{
              state: pending ? 'loading' : invalid ? 'error' : 'hint',
              messages: {
                error:
                  'Enter a complete DOI, PMC ID or link from doi.org or PubMed Central.',
                loading: 'the paper record…',
              },
            }}
            readOnly={pending}
            onChange={() => {
              setInvalid(false)
            }}
          />
          <Text variant="caption" id={sourcesHint}>
            We import automatically from{' '}
            <Link href="/sources">these sources</Link>.
          </Text>
        </>
      )}
      {asking && (
        <RequestQuestion value={value} onChange={setValue} pending={pending} />
      )}
      <div className={styles.action}>
        {!known && (
          <label className={styles.toggle}>
            <input
              type="checkbox"
              role="switch"
              checked={asking}
              disabled={pending}
              onChange={(event) => {
                const { checked, form } = event.currentTarget
                setAsking(checked)
                if (checked)
                  requestAnimationFrame(() => {
                    form?.querySelector('textarea')?.focus()
                  })
              }}
            />
            Add a public question
          </label>
        )}
        <Button
          type="submit"
          disabled={pending || (asking && !question.safeParse(value).success)}
        >
          {asking ? 'Request a check' : 'Import paper'}
        </Button>
      </div>
    </form>
  )
}
