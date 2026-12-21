import { Button } from '../../atoms/button/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import css from './analytics-preference.module.css'

export function AnalyticsPreference({
  enabled,
  onChange,
}: {
  enabled: boolean | null
  onChange: (enabled: boolean) => void
}) {
  if (enabled === null) {
    return (
      <aside aria-label="Analytics cookies" className={css.banner}>
        <div className={css.content}>
          <Text>
            Allow Google Analytics to use cookies to count page visits? You can
            change your choice in the footer.
          </Text>
          <div className={css.actions}>
            <Button
              variant="secondary"
              onClick={() => {
                onChange(false)
              }}
            >
              Decline Analytics
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                onChange(true)
              }}
            >
              Allow Analytics
            </Button>
          </div>
        </div>
      </aside>
    )
  }
  return (
    <footer aria-label="Analytics settings">
      <Text variant="caption">
        Allow Google Analytics to count the pages you visit.
      </Text>{' '}
      <Button
        variant="quiet"
        aria-pressed={enabled}
        onClick={() => {
          onChange(!enabled)
        }}
      >
        Analytics
      </Button>
    </footer>
  )
}
