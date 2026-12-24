import { Link } from '../../atoms/link/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import css from './analytics.module.css'

export type MonthlyTraffic = {
  month: string
  activeUsers: number
  pageViews: number
}

const monthName = new Intl.DateTimeFormat('en', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})
const count = new Intl.NumberFormat('en')

function range(start: number) {
  return count.formatRange(start, start + 99)
}

export function Analytics({ months }: { months: readonly MonthlyTraffic[] }) {
  return (
    <section className={css.page} aria-labelledby="analytics-title">
      <Text as="h1" variant="title" id="analytics-title">
        Traffic overview
      </Text>
      {months.length === 0 ? (
        <Text variant="heading">No monthly report available</Text>
      ) : (
        <table className={css.reports}>
          <thead>
            <tr>
              <th scope="col">Month</th>
              <th scope="col">Active users</th>
              <th scope="col">Page views</th>
            </tr>
          </thead>
          <tbody>
            {months.map(({ month, activeUsers, pageViews }) => (
              <tr key={month}>
                <th scope="row">
                  <time dateTime={month}>
                    {monthName.format(new Date(month))}
                  </time>
                </th>
                <td>{range(activeUsers)}</td>
                <td>{range(pageViews)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <Text variant="caption" as="p" className={css.method}>
        Only browsers that allowed Google Analytics are counted. A month appears
        when it has at least 100 active users.{' '}
        <Link href="https://github.com/TPotGroup/PaperSnitch/tree/main/apps/web/src/ui/templates/analytics">
          Dashboard source and reporting method
        </Link>
      </Text>
    </section>
  )
}
