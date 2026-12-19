import { proposePaper, type PaperProposal } from '@papersnitch/contracts'
import { useState } from 'react'
import { Button } from '../../atoms/button/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import { TextField } from '../../molecules/text-field/index.tsx'
import styles from './import-form.module.css'

export type ImportFormProps = {
  onSubmit: (proposal: PaperProposal) => void
  initialRef?: string | undefined
  pending?: boolean
}

export function ImportForm({
  onSubmit,
  initialRef,
  pending = false,
}: ImportFormProps) {
  const [invalid, setInvalid] = useState(false)
  return (
    <form
      className={styles.form}
      onSubmit={(event) => {
        event.preventDefault()
        if (pending) return
        const form = event.currentTarget
        const result = proposePaper.body.safeParse({
          ref: new FormData(form).get('ref'),
        })
        if (!result.success) {
          setInvalid(true)
          form.querySelector('input')?.focus()
          return
        }
        onSubmit(result.data)
      }}
    >
      <TextField
        name="ref"
        clearable
        autoComplete="off"
        label="DOI, PMC ID or link"
        placeholder="For example, PMC9481799"
        defaultValue={initialRef}
        feedback={{
          state: pending ? 'loading' : invalid ? 'error' : 'hint',
          messages: {
            hint: 'Use links from doi.org or PubMed Central.',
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
      <div className={styles.action}>
        <Text variant="caption">
          We check the library first. Anyone can see a submitted reference and
          its import status.
        </Text>
        <Button type="submit" disabled={pending}>
          Import paper
        </Button>
      </div>
    </form>
  )
}
