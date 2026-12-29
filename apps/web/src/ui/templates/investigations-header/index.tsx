import { Link } from '../../atoms/link/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import tabs from '../../tab-strip.module.css'
import css from './investigations-header.module.css'

const views = [
  ['claims', 'Claim impact', '/investigations'],
  ['discussions', 'Discussions', '/investigations?view=discussions'],
  ['questions', 'Research questions', '/questions'],
  ['findings', 'Independent research', '/findings'],
] as const

export function InvestigationsHeader({
  view,
}: {
  view: (typeof views)[number][0]
}) {
  return (
    <header className={css.header}>
      <Text variant="title">Investigations</Text>
      <nav className={tabs.strip} aria-label="Investigations">
        {views.map(([id, label, href]) => (
          <Link
            key={id}
            href={href}
            aria-current={view === id ? 'page' : undefined}
          >
            {label}
          </Link>
        ))}
      </nav>
    </header>
  )
}
