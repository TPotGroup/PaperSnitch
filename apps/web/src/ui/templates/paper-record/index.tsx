import type { PaperRecord } from '../../../paper-records.ts'
import { Link } from '../../atoms/link/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import type { Result } from '../../data.ts'
import { LoadState } from '../../molecules/load-state/index.tsx'
import css from './paper-record.module.css'

export function PaperRecordPage({
  paper,
  library,
  audit,
}: {
  paper: PaperRecord
  library: Result<string | null>
  audit?: { checkedAt: string; status: number | null } | undefined
}) {
  return (
    <article className={css.record}>
      <header>
        <Link href={'/blog/' + paper.post}>Back to the post</Link>
        <Text variant="title">{paper.title}</Text>
        <Text>DOI {paper.doi}</Text>
      </header>
      <section aria-labelledby="publication-status">
        <Text variant="heading" id="publication-status">
          Publication status
        </Text>
        {paper.notice ? (
          <Text>
            Retracted ·{' '}
            <Link href={paper.notice}>Read the retraction notice</Link>
          </Text>
        ) : (
          <Text>This record has no documented retraction.</Text>
        )}
      </section>
      <section aria-labelledby="paper-access">
        <Text variant="heading" id="paper-access">
          Paper access
        </Text>
        {'data' in library ? (
          library.data ? (
            <Link href={'/papers/' + library.data}>
              Open the library record
            </Link>
          ) : (
            <Text>
              Paper unavailable in the library. This record keeps its DOI and
              the post that cites it.
            </Text>
          )
        ) : (
          <LoadState
            subject="the library record"
            onRetry={'retry' in library ? library.retry : undefined}
          />
        )}
        <Text variant="caption" as="p">
          {!audit
            ? 'The publisher link has no recorded check.'
            : 'Publisher link checked ' +
              audit.checkedAt.slice(0, 10) +
              (audit.status === null
                ? ' · no response'
                : ' · HTTP ' + String(audit.status))}
        </Text>
        <Text variant="caption" as="p">
          This check measures access to the publisher page. Journal notices
          establish retraction status.
        </Text>
        <Link href={'https://doi.org/' + paper.doi}>
          Try the publisher link
        </Link>
      </section>
    </article>
  )
}
