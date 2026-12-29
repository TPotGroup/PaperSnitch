import { Link } from '../../atoms/link/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import type { Result } from '../../data.ts'
import { BridgeContribution } from '../../molecules/bridge-contribution/index.tsx'
import { LoadState } from '../../molecules/load-state/index.tsx'
import css from './research-directory.module.css'

type Entry = {
  name: string
  href: string
  description?: string
  website?: string
  repository?: string
}

export function ResearchDirectory({
  kind,
  entries,
}: {
  kind: 'project' | 'source'
  entries: Result<Entry[]>
}) {
  const projects = kind === 'project'
  const title = projects ? 'Independent projects' : 'Paper sources'
  return (
    <div className={css.directory}>
      <header>
        <Text variant="title">{title}</Text>
        <Text>
          {projects
            ? 'Search published research checks by the project that reported them.'
            : 'Search the library by the provider of its paper records.'}
        </Text>
        <Link href={projects ? '/findings' : '/library'}>
          {projects ? 'Search all findings' : 'Search the full library'}
        </Link>
      </header>
      {'data' in entries ? (
        entries.data.length ? (
          <ul className={css.entries}>
            {entries.data.map(
              ({ name, href, description, website, repository }) => (
                <li key={href}>
                  <Text variant="heading">
                    <Link href={href}>{name}</Link>
                  </Text>
                  {description && <Text>{description}</Text>}
                  {(website || repository) && (
                    <div className={css.projectLinks}>
                      {website && (
                        <Link
                          href={website}
                          aria-label={'Project website for ' + name}
                          newTab
                        >
                          Project website
                        </Link>
                      )}
                      {repository && (
                        <Link
                          href={repository}
                          aria-label={name + ' GitHub repository'}
                          newTab
                        >
                          GitHub repository
                        </Link>
                      )}
                    </div>
                  )}
                </li>
              ),
            )}
          </ul>
        ) : (
          <Text role="status">
            No independent projects have been indexed yet.
          </Text>
        )
      ) : (
        <LoadState
          subject={title.toLowerCase()}
          onRetry={'retry' in entries ? entries.retry : undefined}
        />
      )}
      <BridgeContribution kind={kind} />
    </div>
  )
}
