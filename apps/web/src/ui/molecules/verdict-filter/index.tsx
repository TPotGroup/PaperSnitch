import { claimVerdict, claimVerdictFilter } from '@papersnitch/contracts'
import { Select } from '../../atoms/select/index.tsx'

export type Verdict = ReturnType<typeof claimVerdictFilter.parse>
export const verdictLabels = {
  supported: 'Supported',
  contradicted: 'Contradicted',
  mixed: 'Mixed',
  unresolved: 'Unresolved',
}

export function VerdictFilter({
  label,
  value,
  onChange,
}: {
  label: string
  value?: Verdict | undefined
  onChange: (verdict?: Verdict) => void
}) {
  return (
    <Select
      label={label}
      value={value ?? ''}
      onChange={(event) => {
        onChange(claimVerdictFilter.safeParse(event.currentTarget.value).data)
      }}
    >
      <option value="">All verdicts</option>
      {claimVerdict.options.map((verdict) => (
        <option key={verdict} value={verdict}>
          {verdictLabels[verdict]}
        </option>
      ))}
      <option value="none">No published verdict</option>
    </Select>
  )
}
