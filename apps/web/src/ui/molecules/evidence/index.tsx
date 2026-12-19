import { documentUrl } from '../../../api/papers/get-document.ts'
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
  function reference(passage: Passage, index: number, source = passage.source) {
    const { paperId, versionId, firstPage, lastPage, locator, quotation } =
      passage
    const reason = unavailable?.(paperId)
    const extract = source?.status === 'unavailable' ? undefined : source
    const page = extract?.page ?? firstPage
    const status = extract?.status
    const label =
      firstPage === lastPage
        ? 'Page ' + String(firstPage)
        : 'Pages ' + String(firstPage) + '–' + String(lastPage)
    return (
      <div className={css.reference} key={index}>
        {reason ? (
          <Text variant="label">
            {label}
            {locator ? ' · ' + locator : ''} · {reason}
          </Text>
        ) : (
          <Link
            href={pageUrl({ paperId, version: versionId, page })}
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
              onOpen(
                page === firstPage ? passage : { ...passage, firstPage: page },
              )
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
        {quotation && (
          <>
            <Text variant="label">Agent quotation</Text>
            <Text variant="quote">{quotation}</Text>
            {status === 'match' ? (
              <Text variant="label" className={css.match}>
                Matches page text
              </Text>
            ) : status === 'no-match' ? (
              <Text variant="label" className={css.warning}>
                No match in page text
              </Text>
            ) : null}
          </>
        )}
        {extract ? (
          <>
            <Text variant="label">Page {page} extract</Text>
            <Text variant="quote" className={css.extract}>
              {extract.startsMidPage && '…'}
              {extract.text}
              {extract.endsMidPage && '…'}
            </Text>
          </>
        ) : (
          (quotation || source) && (
            <Text variant="label" className={css.warning}>
              Page text unavailable
            </Text>
          )
        )}
        {quotation && extract && (
          <Text variant="caption">
            {status === 'match'
              ? 'The match checks the wording only.'
              : 'The search checks exact text on each page. PDF text can differ.'}
          </Text>
        )}
        {(quotation || source) && (
          <Link
            href={documentUrl(paperId, versionId) + '#page=' + String(page)}
            newTab
          >
            Check PDF
          </Link>
        )}
      </div>
    )
  }
  if (!evidence.passages.length && !evidence.analyses.length) return null
  return (
    <div className={css.evidence}>
      {evidence.passages.map((passage, index) => reference(passage, index))}
      {evidence.analyses.map(
        ({ from, to, sources, relation, explanation }, index) => (
          <div key={index} className={css.analysis}>
            <Text variant="subheading">Compare passages</Text>
            <div className={css.pair}>
              {reference(from, 0, sources.from)}
              {reference(to, 1, sources.to)}
            </div>
            <div className={css.interpretation}>
              <Text as="h4" variant="label">
                Agent interpretation
              </Text>
              <Text variant="caption">Proposed relation · {relation}</Text>
              <Markdown source={explanation} />
            </div>
          </div>
        ),
      )}
    </div>
  )
}
