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
      <header>
        <Text as="h1" variant="title" id="analytics-title">
          Traffic overview
        </Text>
        <Text>
          These monthly ranges include visits from browsers that allowed Google
          Analytics. PaperSnitch publishes a month only when it has at least 100
          active users.
        </Text>
      </header>
      {months.length === 0 ? (
        <div className={css.panel}>
          <Text variant="heading">No monthly report available</Text>
          <Text>Published reports will appear here.</Text>
        </div>
      ) : (
        <div className={css.reports}>
          {months.map(({ month, activeUsers, pageViews }) => (
            <article className={css.panel} key={month}>
              <Text variant="heading">
                <time dateTime={month}>
                  {monthName.format(new Date(month))}
                </time>
              </Text>
              <dl className={css.metrics}>
                <div>
                  <dt>Active users</dt>
                  <dd>{range(activeUsers)}</dd>
                </div>
                <div>
                  <dt>Page views</dt>
                  <dd>{range(pageViews)}</dd>
                </div>
              </dl>
            </article>
          ))}
        </div>
      )}
      <Link href="https://github.com/TPotGroup/PaperSnitch/tree/main/apps/web/src/ui/templates/analytics">
        Dashboard source and reporting method
      </Link>
    </section>
  )
}
