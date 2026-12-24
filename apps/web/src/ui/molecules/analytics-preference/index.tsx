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
          <div>
            <Text variant="label" as="h2">
              Can we count your visits?
            </Text>
            <Text>
              Google Analytics would set cookies to count the pages you open.
              You can change this at the bottom of any page.
            </Text>
          </div>
          <div className={css.actions}>
            <Button
              variant="secondary"
              onClick={() => {
                onChange(false)
              }}
            >
              No, don’t count
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                onChange(true)
              }}
            >
              Yes, count my visits
            </Button>
          </div>
        </div>
      </aside>
    )
  }
  return (
    <footer aria-label="Analytics cookies" className={css.setting}>
      <Text variant="caption">
        Google Analytics {enabled ? 'counts' : 'does not count'} your visits.
      </Text>
      <Button
        variant="quiet"
        onClick={() => {
          onChange(!enabled)
        }}
      >
        {enabled ? 'Stop counting my visits' : 'Count my visits'}
      </Button>
    </footer>
  )
}
