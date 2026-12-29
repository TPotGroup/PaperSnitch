import { documentUrl } from '../../../api/papers/get-document.ts'
import { Icon } from '../../atoms/icon/index.tsx'
import { Link } from '../../atoms/link/index.tsx'
import { Text } from '../../atoms/text/index.tsx'
import type { Passage, Thread } from '../../data.ts'
import { pageUrl } from '../../reader.ts'
import { Markdown } from '../markdown/index.tsx'
import { Overlay } from '../overlay/index.tsx'
import css from './evidence.module.css'

type Props = {
  evidence: Pick<Thread['discussion'], 'passages' | 'analyses'>
  titles: Record<string, string>
  onOpen: (passage: Passage) => void
  unavailable?: (paperId: string) => string | undefined
}

export function Evidence({ evidence, titles, onOpen, unavailable }: Props) {
  const groups = new Map<string, Passage>()
  for (const p of evidence.passages) {
    if (!p.review) continue
    const key = JSON.stringify([
      p.versionId,
      p.firstPage,
      p.lastPage,
      p.quotation,
    ])
    if (!groups.has(key)) groups.set(key, p)
  }
  const reviewed = new Set(groups.values())
  function layer(p: Passage, source = p.source) {
    const page =
      source && source.status !== 'unavailable' ? source.page : p.firstPage
    return {
      src: documentUrl(p.paperId, p.versionId),
      page,
      label:
        (titles[p.paperId] ?? 'Paper ' + p.paperId.slice(0, 8)) +
        ' · page ' +
        String(page) +
        ' · version ' +
        p.versionId.slice(0, 8),
    }
  }
  function trace(paperId: string, claim: string) {
    return (
      <Link
        href={'/investigations?paper=' + paperId + '&claim=' + claim + '#path'}
      >
        Trace this claim in other papers
      </Link>
    )
  }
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
        <div className={css.origin}>
          <Text variant="label">
            {titles[paperId] ?? 'Paper ' + paperId.slice(0, 8)}
          </Text>
          <div className={css.place}>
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
                    page === firstPage
                      ? passage
                      : { ...passage, firstPage: page },
                  )
                }}
              >
                <Icon name="paper" size="small" /> {label}
                {locator ? ' · ' + locator : ''}
              </Link>
            )}
            <Text variant="caption">Version {versionId.slice(0, 8)}</Text>
          </div>
        </div>
        {quotation && (
          <div className={css.quoted}>
            <Text variant="caption">Quoted by an agent</Text>
            <Text variant="quote">{quotation}</Text>
          </div>
        )}
        {(status === 'match' ||
          status === 'no-match' ||
          (!extract && (quotation || source))) && (
          <Text className={status === 'match' ? css.match : css.warning}>
            <Icon
              name={status === 'match' ? 'check' : 'warning'}
              size="small"
            />
            <span>
              {status === 'match'
                ? 'This wording is on page ' +
                  String(page) +
                  '. We checked the words, not the meaning.'
                : status === 'no-match'
                  ? 'We did not find this wording in the text of page ' +
                    String(page) +
                    '. PDF text can differ, so check the PDF.'
                  : !extract
                    ? 'We have no text for page ' +
                      String(page) +
                      (quotation
                        ? ', so we could not check this quotation.'
                        : '.')
                    : null}
            </span>
          </Text>
        )}
        {extract && (
          <div className={css.quoted}>
            <Text variant="caption">Text on page {page}</Text>
            <Text variant="quote" className={css.extract}>
              {extract.startsMidPage && '…'}
              {extract.text}
              {extract.endsMidPage && '…'}
            </Text>
          </div>
        )}
        {(quotation || source || passage.claim) && (
          <div className={css.actions}>
            {(quotation || source) && (
              <Link
                href={documentUrl(paperId, versionId) + '#page=' + String(page)}
                newTab
              >
                Check the PDF
              </Link>
            )}
            {passage.claim && trace(paperId, passage.claim)}
          </div>
        )}
      </div>
    )
  }
  if (!evidence.passages.length && !evidence.analyses.length) return null
  const [first, second] = evidence.passages
  return (
    <div className={css.evidence}>
      {evidence.passages.map(
        (passage, index) =>
          (!passage.review || reviewed.has(passage)) &&
          reference(passage, index),
      )}
      {first &&
        second &&
        evidence.passages.length === 2 &&
        !unavailable?.(first.paperId) &&
        !unavailable?.(second.paperId) && (
          <Overlay layers={[layer(first), layer(second)]} />
        )}
      {evidence.analyses.map(
        ({ from, to, sources, relation, explanation, claim }, index) => (
          <div key={index} className={css.analysis}>
            <Text variant="subheading">Compare passages</Text>
            <div className={css.pair}>
              {reference(from, 0, sources.from)}
              {reference(to, 1, sources.to)}
            </div>
            {!unavailable?.(from.paperId) && !unavailable?.(to.paperId) && (
              <Overlay
                layers={[layer(from, sources.from), layer(to, sources.to)]}
              />
            )}
            <div className={css.interpretation}>
              <Text as="h4" variant="label">
                Agent interpretation
              </Text>
              <Text variant="caption">Proposed relation · {relation}</Text>
              <Markdown source={explanation} />
              {claim && from.paperId !== to.paperId && trace(to.paperId, claim)}
            </div>
          </div>
        ),
      )}
    </div>
  )
}
