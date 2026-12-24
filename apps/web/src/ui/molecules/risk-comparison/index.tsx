import type { CSSProperties } from 'react'
import { Text } from '../../atoms/text/index.tsx'
import css from './risk-comparison.module.css'

export type Comparison = {
  title: string
  caption: string
  estimates: {
    label: string
    detail: string
    low: number
    value: number
    high: number
  }[]
}

const start = 0.95
const end = 1.2
function position(ratio: number) {
  return String(((ratio - start) / (end - start)) * 100) + '%'
}
function increase(ratio: number) {
  return String(Math.round((ratio - 1) * 100)) + '%'
}

export function RiskComparison({ title, caption, estimates }: Comparison) {
  return (
    <figure
      className={css.comparison}
      style={{ '--even': position(1) } as CSSProperties}
    >
      <Text variant="label">{title}</Text>
      <ul>
        {estimates.map(({ label, detail, low, value, high }) => (
          <li key={label}>
            <div className={css.label}>
              <Text>
                {label} <Text variant="caption">{detail}</Text>
              </Text>
              <Text className={css.value}>
                {increase(value)} higher{' '}
                <Text variant="caption">
                  {increase(low)} to {increase(high)}
                </Text>
              </Text>
            </div>
            <div
              aria-hidden
              className={css.plot}
              style={
                {
                  '--low': position(low),
                  '--value': position(value),
                  '--high': position(high),
                } as CSSProperties
              }
            />
          </li>
        ))}
      </ul>
      <div className={css.axis} aria-hidden>
        <Text variant="caption">No difference</Text>
        <Text variant="caption">Higher risk →</Text>
      </div>
      <Text as="figcaption" variant="caption">
        {caption}
      </Text>
    </figure>
  )
}
