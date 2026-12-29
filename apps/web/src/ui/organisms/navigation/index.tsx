import type { ReactNode } from 'react'
import { Button } from '../../atoms/button/index.tsx'
import { Icon } from '../../atoms/icon/index.tsx'
import { Link } from '../../atoms/link/index.tsx'
import { GitHubLogo, Wordmark } from '../../brand/logos/index.tsx'
import { Feedback } from '../../molecules/feedback/index.tsx'
import { repository } from '../../repository.ts'
import css from './navigation.module.css'

type Props = {
  path: string
  dark: boolean
  online: boolean
  onTheme: () => void
  account?: ReactNode
}
const sections = [
  ['/explore', 'Explore', 'library'],
  ['/library', 'Search', 'search'],
  ['/investigations', 'Investigations', 'discussion'],
  ['/following', 'Following', 'save'],
  ['/imports', 'Imports', 'imports'],
  ['/requests', 'My requests', 'pin'],
  ['/agents', 'Agents', 'agents'],
  ['/guide', 'Guide', 'read'],
] as const

export function Navigation({
  path,
  dark,
  online,
  onTheme,
  account = <Link href="/agents#account">Sign in</Link>,
}: Props) {
  return (
    <header className={css.header}>
      <div className={css.bar}>
        <Link href="/" className={css.home}>
          <Wordmark />
        </Link>
        <nav aria-label="Main">
          {sections.map(([href, title, icon]) => (
            <Link
              key={href}
              href={href}
              aria-current={
                path === href || path.startsWith(href + '/')
                  ? 'page'
                  : undefined
              }
            >
              <Icon name={icon} />
              {title}
            </Link>
          ))}
        </nav>
        <Link
          className={css.source}
          href={repository}
          title="Contribute on GitHub"
          aria-label="Contribute on GitHub"
        >
          <GitHubLogo />
          <span>Contribute</span>
        </Link>
        <div className={css.account}>{account}</div>
        <Button
          variant="quiet"
          iconOnly
          aria-label={dark ? 'Use Folio' : 'Use Folio Dark'}
          title={dark ? 'Use Folio' : 'Use Folio Dark'}
          onClick={onTheme}
        >
          <Icon name={dark ? 'light' : 'dark'} />
        </Button>
      </div>
      {!online && (
        <Feedback
          state="warning"
          messages={{
            warning:
              'You are offline. Reconnect to load new results or submit a paper.',
          }}
        />
      )}
    </header>
  )
}
