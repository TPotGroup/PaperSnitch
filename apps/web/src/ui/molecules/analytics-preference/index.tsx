import { Button } from '../../atoms/button/index.tsx'
import { Text } from '../../atoms/text/index.tsx'

export function AnalyticsPreference({
  enabled,
  onChange,
}: {
  enabled: boolean
  onChange: (enabled: boolean) => void
}) {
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
