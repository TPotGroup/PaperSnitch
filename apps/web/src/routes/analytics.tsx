import { createFileRoute } from '@tanstack/react-router'
import {
  Analytics,
  type MonthlyTraffic,
} from '../ui/templates/analytics/index.tsx'

const months: readonly MonthlyTraffic[] = []

export const Route = createFileRoute('/analytics')({
  head: () => ({ meta: [{ title: 'Traffic overview · PaperSnitch' }] }),
  component: TrafficPage,
})

function TrafficPage() {
  return <Analytics months={months} />
}
