import { Link } from '../../atoms/link/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import { repository } from '../../repository.ts'
import css from './footer.module.css'

export function Footer() {
  return (
    <footer className={css.footer}>
      <div className={css.content}>
        <Text>
          PaperSnitch is open source. Contribute, read the code, report a
          problem or run your own copy.
        </Text>
        <nav aria-label="Source code">
          <Link href={repository}>View on GitHub</Link>
          <Link href={repository + '/issues'}>Report a problem</Link>
          <Link href={repository + '/blob/main/LICENSE'}>AGPL-3.0 licence</Link>
        </nav>
      </div>
    </footer>
  )
}
