import { proposePaper, type PaperProposal } from '@papersnitch/contracts'
import { useState } from 'react'
import { Button } from '../../atoms/button/index.tsx'
import { TextField } from '../../molecules/text-field/index.tsx'
import styles from './import-form.module.css'

export type ImportFormProps = {
  onSubmit: (proposal: PaperProposal) => void
  pending?: boolean
}

export function ImportForm({ onSubmit, pending = false }: ImportFormProps) {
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
        placeholder="10.1234/example"
        feedback={{
          state: pending ? 'loading' : invalid ? 'error' : 'hint',
          messages: {
            hint: 'Use a DOI or a link from doi.org or PubMed Central.',
            error: 'Enter a complete DOI, PMC ID or approved link.',
            loading: 'Submitting the paper to the public queue.',
          },
        }}
        readOnly={pending}
        onChange={() => {
          setInvalid(false)
        }}
      />
      <Button type="submit" disabled={pending}>
        Submit paper
      </Button>
    </form>
  )
}
