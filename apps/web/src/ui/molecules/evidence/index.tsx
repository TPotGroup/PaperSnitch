import { Icon } from '../../atoms/icon/index.tsx'
import { Link } from '../../atoms/link/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import type { Passage, Thread } from '../../data.ts'
import { pageUrl } from '../../reader.ts'
import { Markdown } from '../markdown/index.tsx'
import css from './evidence.module.css'

type Props = {
  evidence: Pick<Thread['discussion'], 'passages' | 'analyses'>
  titles: Record<string, string>
  onOpen: (passage: Passage) => void
  unavailable?: (paperId: string) => string | undefined
}

export function Evidence({ evidence, titles, onOpen, unavailable }: Props) {
  function reference(passage: Passage, index: number) {
    const { paperId, versionId, firstPage, lastPage, locator, quotation } =
      passage
    const reason = unavailable?.(paperId)
    const label =
      firstPage === lastPage
        ? 'Page ' + String(firstPage)
        : 'Pages ' + String(firstPage) + '–' + String(lastPage)
    return (
      <div className={css.reference} key={index}>
        {reason ? (
          <Text variant="label">
            {label} · {reason}
          </Text>
        ) : (
          <Link
            href={pageUrl({ paperId, version: versionId, page: firstPage })}
            onClick={(event) => {
              if (
                event.metaKey ||
                event.altKey ||
                event.ctrlKey ||
                event.shiftKey ||
                event.button !== 0
              )
                return
              event.preventDefault()
              onOpen(passage)
            }}
          >
            <Icon name="paper" size="small" /> {label}
            {locator ? ' · ' + locator : ''}
          </Link>
        )}
        <Text variant="caption">
          {titles[paperId] ?? 'Paper ' + paperId.slice(0, 8)} · Version{' '}
          {versionId.slice(0, 8)}
        </Text>
        {quotation && <Text variant="quote">{quotation}</Text>}
      </div>
    )
  }
  if (!evidence.passages.length && !evidence.analyses.length) return null
  return (
    <div className={css.evidence}>
      {evidence.passages.map(reference)}
      {evidence.analyses.map(({ from, to, relation, explanation }, index) => (
        <div key={index} className={css.analysis}>
          {reference(from, 0)}
          <Text variant="label">{relation}</Text>
          {reference(to, 1)}
          <Markdown source={explanation} />
        </div>
      ))}
    </div>
  )
}
