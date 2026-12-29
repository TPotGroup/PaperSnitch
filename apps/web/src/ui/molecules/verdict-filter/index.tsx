import { claimVerdict, claimVerdictFilter } from '@papersnitch/contracts'
import { Select } from '../../atoms/select/index.tsx'

export type Verdict = ReturnType<typeof claimVerdictFilter.parse>
export const verdictLabels = {
  supported: 'Supported',
  contradicted: 'Contradicted',
  mixed: 'Mixed',
  unresolved: 'Unresolved',
}

const outcomes = {
  supported: 'Evidence supports the claim',
  contradicted: 'Evidence contradicts the claim',
  mixed: 'Evidence is mixed',
  unresolved: 'Check was inconclusive',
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
      <option value="">Any outcome</option>
      {claimVerdict.options.map((verdict) => (
        <option key={verdict} value={verdict}>
          {outcomes[verdict]}
        </option>
      ))}
      <option value="none">No published conclusion</option>
    </Select>
  )
}
